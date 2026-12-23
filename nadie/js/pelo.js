// Cejas y pestañas, pelo a pelo. Cada pelo son tres puntos que viajan con la malla; la tarjeta gráfica dibuja la cinta.
import * as T from '../vendor/three/three.min.js'; import { GLSL_LUZ, uLuz } from './luz.js'; import { estiloDe } from './personas.js';
const azar = s => () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;

const VS = /* glsl */`
attribute vec3 p0, p1, p2; attribute vec2 aA; varying vec3 vW, vT; varying float vV; varying float vU; uniform vec3 uCam; uniform float uPx;
void main() { float v = position.y; vec3 a = mix(p0, p1, v), b = mix(p1, p2, v), P = mix(a, b, v), t = normalize(b - a + 1e-5); vec3 V = uCam - P; float d = length(V); vec3 s = normalize(cross(t, V)); float w = aA.x * (1. - .86 * v * v), m = uPx * d; vU = min(1., w / m); w = max(w, m); P += s * position.x * w * .5; vW = P; vT = t; vV = v + aA.y * 0.; vU *= mix(1., .75, aA.y); gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.); }`;
const FS = GLSL_LUZ + /* glsl */`varying vec3 vW, vT; varying float vV, vU; uniform vec3 uColor;
void main() { vec3 V = normalize(uCam - vW), L = normalize(uCaja - vW), R = normalize(uRecorte - vW), t = normalize(vT); float sh = sombra(vW, L * .6); float tl = dot(t, L), tv = dot(t, V), sl = sqrt(max(0., 1.-tl*tl)), sv = sqrt(max(0., 1.-tv*tv)), e = pow(max(0., sl*sv - tl*tv), 28.);
  vec3 c = uColor * (uClave * sh * sl * .32 + ambiente(vec3(0., .4, .6)) * 1.2) + uClave * sh * e * vec3(.014, .011, .009) + uRecorteC * uColor * .10; gl_FragColor = vec4(c, vU * smoothstep(1.02, .75, vV)); }`;

export class Pelo {
  constructor(m, def, gesto) {
    this.m = m; const es = estiloDe(m.quien), ce = es.ceja, pe = es.pestana, P = def.base, r = azar(es.semilla), h = this.pelos = []; const g3 = i => [P[i*3], P[i*3+1], P[i*3+2]];
    // ── pestañas: sobre las tiras del modelo, agrupadas en mechones como las de verdad ──
    for (const k of 'ID') m.ojos[k].tiras.forEach((f, ti) => {
      const arriba = P[f[0][9]*3+1] > m.ojos[k].c[1], n = arriba ? 64 : 30;
      for (let i = 0; i < n; i++) { let s = (i + .2 + r()*.6) / n; const mech = Math.round(s * (arriba ? 24 : 17)) / (arriba ? 24 : 17), punta = s + (mech - s) * (arriba ? .62 : .45) + (r()-.5)*.02, l = (arriba ? Math.min(.8, .74*pe.largo) : .52) * (.72 + .45*r()) * (.55 + .45*Math.sin(Math.PI*Math.min(1, Math.max(0, s*.9+.08))));
        const en = (u, v) => { u = Math.min(.9999, Math.max(0, u))*18; v = Math.min(.9999, Math.max(0, v))*5; const a = u|0, b = v|0, x = u-a, y = v-b; return [[f[b][a], (1-x)*(1-y)], [f[b][a+1], x*(1-y)], [f[b+1][a], (1-x)*y], [f[b+1][a+1], x*y]]; };
        h.push({ t: 0, p: [en(s, 0), en(s + (punta-s)*.4, l*.5), en(punta, l)], e: arriba ? pe.largo : 1, w: (arriba ? .0105 : .007) * pe.grueso, f: arriba ? 0 : 1 }); } });
    // ── cejas ──
    const [ci, cn] = m.grupos.Face, tris = []; for (let q = ci; q < ci+cn; q++) { const v = [...m.quads.subarray(q*4, q*4+4)].map(i => m.vertice[i]); if (v.some(i => P[i*3+2] < 5 || P[i*3+1] < m.ojos.I.c[1] || P[i*3+1] > 9)) continue; tris.push([v[0], v[1], v[2]]); if (v[3] !== v[2]) tris.push([v[0], v[2], v[3]]); }
    const toca = (x, y) => { for (const t of tris) { const [a, b, c] = t.map(g3), d = (b[1]-c[1])*(a[0]-c[0]) + (c[0]-b[0])*(a[1]-c[1]); if (Math.abs(d) < 1e-9) continue; const u = ((b[1]-c[1])*(x-c[0]) + (c[0]-b[0])*(y-c[1]))/d, v = ((c[1]-a[1])*(x-c[0]) + (a[0]-c[0])*(y-c[1]))/d; if (u >= 0 && v >= 0 && u+v <= 1) return { t, b: [u, v, 1-u-v] }; } return null; };
    const R0 = gesto.R0, L = (ids, s, j) => { const q = Math.min(3.999, s*4), i = q|0, f = q-i; return R0[ids[i]*3+j]*(1-f) + R0[ids[i+1]*3+j]*f; };
    for (const [ba, su, sg] of [[[285, 295, 282, 283, 276], [336, 296, 334, 293, 300], 1], [[55, 65, 52, 53, 46], [107, 66, 105, 63, 70], -1]]) {
      const N = ce.n, asim = sg > 0 ? .02 : -.03; for (let i = 0; i < N; i++) {
        const s = r()**.92, medio = .5 + (r()+r()+r()-1.5)*.62, dens = Math.min(1, (s+.03)/.12) * (s > .8 ? 1 - (s-.8)*2.6 : 1); if (r() > dens) continue;
        const ancho = ce.ancho * (.80 - ce.afila*s**1.3), v = .47 + asim + (medio-.5)*ancho*1.5, x = L(ba, s, 0)*(1-v) + L(su, s, 0)*v + (r()-.5)*.06, y = L(ba, s, 1)*(1-v) + L(su, s, 1)*v - .12 - .10*Math.sin(s*2.6) + ce.alto + ce.arco*Math.exp(-(((s-.62)/.26)**2)), q = toca(x, y); if (!q) continue;
        // dirección: hacia arriba junto a la nariz, tumbada hacia fuera en la cola; los de arriba peinan hacia abajo
        const ab = (medio-.5)*2, an = 1.25*(1-s)**2.2 + .18 - ab*.42*Math.min(1, s*3) - .42*s + (r()-.5)*.34, l = (.42 + .34*Math.sin(Math.PI*Math.min(1, s*1.1+.12))) * (.65 + .6*r()), dx = Math.cos(an)*sg, dy = Math.sin(an);
        const [a, b, c] = q.t.map(g3), e1 = b.map((z, j) => z-a[j]), e2 = c.map((z, j) => z-a[j]), n = cruz(e1, e2), nn = Math.hypot(...n); n.forEach((_, j) => n[j] /= nn); const D = [dx, dy, 0], dn = n[0]*dx+n[1]*dy; D.forEach((_, j) => D[j] -= dn*n[j]); const dl = Math.hypot(...D);
        const loc = v3 => { const G11 = e1[0]**2+e1[1]**2+e1[2]**2, G22 = e2[0]**2+e2[1]**2+e2[2]**2, G12 = e1[0]*e2[0]+e1[1]*e2[1]+e1[2]*e2[2], A = v3[0]*e1[0]+v3[1]*e1[1]+v3[2]*e1[2], B = v3[0]*e2[0]+v3[1]*e2[1]+v3[2]*e2[2], d = G11*G22-G12*G12; return [(A*G22-B*G12)/d, (B*G11-A*G12)/d, v3[0]*n[0]+v3[1]*n[1]+v3[2]*n[2]]; };
        const cv = -.10*l*sg*(.4+r()), o1 = D.map((z, j) => z/dl*l*.5 + n[j]*(.05+.03*r())), o2 = D.map((z, j) => z/dl*l + n[j]*(.045+.05*r())); o2[1] += -Math.abs(cv)*.8;
        h.push({ t: 1, v: q.t, b: q.b, o1: loc(o1), o2: loc(o2), w: .0062 + .0048*r(), f: .1 + .5*r()*r() });
      } }
    const n = h.length, g = this.g = new T.InstancedBufferGeometry(), S = 6, vs = [], ix = []; for (let i = 0; i <= S; i++) { vs.push(-1, i/S, 0, 1, i/S, 0); if (i) { const a = i*2; ix.push(a-2, a-1, a, a, a-1, a+1); } } g.setAttribute('position', new T.Float32BufferAttribute(vs, 3)); g.setIndex(ix); g.instanceCount = n;
    this.at = ['p0', 'p1', 'p2'].map(k => { const a = new T.InstancedBufferAttribute(new Float32Array(n*3), 3); a.setUsage(T.DynamicDrawUsage); g.setAttribute(k, a); return a; }); g.setAttribute('aA', new T.InstancedBufferAttribute(Float32Array.from(h.flatMap(p => [p.w, p.f])), 2));
    this.malla = new T.Mesh(g, new T.ShaderMaterial({ uniforms: { ...uLuz, uPx: this.uPx = { value: .0005 }, uColor: this.uColor = { value: new T.Vector3(...es.pelo) } }, vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false, side: T.DoubleSide })); this.malla.frustumCulled = false; this.malla.renderOrder = 5;
  }
  tinte(que) { this.uColor.value.set(...({ porcelana: [.036, .017, .011], bronce: [.085, .042, .018] }[que] || estiloDe(this.m.quien).pelo)); }
  actualizar(P) {
    const [A, B, C] = this.at.map(a => a.array); this.pelos.forEach((h, i) => { const o = i*3;
      if (h.t === 0) { [A, B, C].forEach((X, j) => { let x = 0, y = 0, z = 0; for (const [v, w] of h.p[j]) { x += P[v*3]*w; y += P[v*3+1]*w; z += P[v*3+2]*w; } X[o] = x; X[o+1] = y; X[o+2] = z; }); if (h.e !== 1) for (const [X, j] of [[B, .5], [C, 1]]) for (let k = 0; k < 3; k++) X[o+k] += (X[o+k] - A[o+k]) * (h.e - 1) * j; return; }
      const a = h.v[0]*3, b = h.v[1]*3, c = h.v[2]*3, ux = P[b]-P[a], uy = P[b+1]-P[a+1], uz = P[b+2]-P[a+2], vx = P[c]-P[a], vy = P[c+1]-P[a+1], vz = P[c+2]-P[a+2]; let nx = uy*vz-uz*vy, ny = uz*vx-ux*vz, nz = ux*vy-uy*vx; const l = 1/(Math.hypot(nx, ny, nz)||1); nx *= l; ny *= l; nz *= l;
      const [q, r, s] = h.b, x = P[a]*q+P[b]*r+P[c]*s - nx*.015, y = P[a+1]*q+P[b+1]*r+P[c+1]*s - ny*.015, z = P[a+2]*q+P[b+2]*r+P[c+2]*s - nz*.015; A[o] = x; A[o+1] = y; A[o+2] = z;
      let [f, g, k] = h.o1; B[o] = x+ux*f+vx*g+nx*k; B[o+1] = y+uy*f+vy*g+ny*k; B[o+2] = z+uz*f+vz*g+nz*k; [f, g, k] = h.o2; C[o] = x+ux*f+vx*g+nx*k; C[o+1] = y+uy*f+vy*g+ny*k; C[o+2] = z+uz*f+vz*g+nz*k; });
    for (const a of this.at) a.needsUpdate = true;
  }
}
const cruz = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
