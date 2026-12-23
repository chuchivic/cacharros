// Cuerpos rígidos con juntas, topes, hilos y suelo. Dinámica por posiciones (XPBD, Müller y otros, 2020): muchos pasos pequeños y una sola
// pasada de correcciones en cada uno. Unidades: la marioneta mide 1; segundos; kilos.
const { sqrt, abs, min, max, sin, cos, asin, atan2, PI, hypot } = Math;
export function gira(q, v, o = [0, 0, 0]) { const [x, y, z, w] = q, a = v[0], b = v[1], c = v[2], tx = 2 * (y * c - z * b), ty = 2 * (z * a - x * c), tz = 2 * (x * b - y * a); o[0] = a + w * tx + y * tz - z * ty; o[1] = b + w * ty + z * tx - x * tz; o[2] = c + w * tz + x * ty - y * tx; return o; }
export function giraInv(q, v, o = [0, 0, 0]) { const x = -q[0], y = -q[1], z = -q[2], w = q[3], a = v[0], b = v[1], c = v[2], tx = 2 * (y * c - z * b), ty = 2 * (z * a - x * c), tz = 2 * (x * b - y * a); o[0] = a + w * tx + y * tz - z * ty; o[1] = b + w * ty + z * tx - x * tz; o[2] = c + w * tz + x * ty - y * tx; return o; }
export const deEje = (e, a) => { const s = sin(a / 2); return [e[0] * s, e[1] * s, e[2] * s, cos(a / 2)]; };
export const qmul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const cx = (a, b, o) => { const x = a[1] * b[2] - a[2] * b[1], y = a[2] * b[0] - a[0] * b[2], z = a[0] * b[1] - a[1] * b[0]; o[0] = x; o[1] = y; o[2] = z; return o; }, d3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const T1 = [0, 0, 0], T2 = [0, 0, 0], T3 = [0, 0, 0], T4 = [0, 0, 0], T5 = [0, 0, 0], RA = [0, 0, 0], RB = [0, 0, 0], N = [0, 0, 0], P1 = [0, 0, 0], P2 = [0, 0, 0];

export class Cuerpo {
  // caja: lados que reparten la masa (solo para la inercia)
  constructor(nombre, x, masa, caja, q = [0, 0, 0, 1]) { this.nombre = nombre; this.x = [...x]; this.q = [...q]; this.v = [0, 0, 0]; this.w = [0, 0, 0]; this.m = masa; this.im = masa ? 1 / masa : 0; const [a, b, c] = caja; this.ii = masa ? [12 / (masa * (b * b + c * c)), 12 / (masa * (a * a + c * c)), 12 / (masa * (a * a + b * b))] : [0, 0, 0]; this.x0 = [...x]; this.q0 = [...q]; this.xa = [...x]; this.qa = [...q]; this.f = [0, 0, 0]; this.t = [0, 0, 0]; }
  punto(l, o = [0, 0, 0]) { gira(this.q, l, o); o[0] += this.x[0]; o[1] += this.x[1]; o[2] += this.x[2]; return o; }
  local(p, o = [0, 0, 0]) { T5[0] = p[0] - this.x[0]; T5[1] = p[1] - this.x[1]; T5[2] = p[2] - this.x[2]; return giraInv(this.q, T5, o); }
  eje(l, o = [0, 0, 0]) { return gira(this.q, l, o); }
  velEn(r, o) { cx(this.w, r, o); o[0] += this.v[0]; o[1] += this.v[1]; o[2] += this.v[2]; return o; }
  iinv(v, o) { giraInv(this.q, v, o); o[0] *= this.ii[0]; o[1] *= this.ii[1]; o[2] *= this.ii[2]; return gira(this.q, [o[0], o[1], o[2]], o); }
  rota(d) { const q = this.q, [x, y, z, w] = q, a = d[0] * .5, b = d[1] * .5, c = d[2] * .5; q[0] += a * w + b * z - c * y; q[1] += b * w + c * x - a * z; q[2] += c * w + a * y - b * x; q[3] += -a * x - b * y - c * z; const l = 1 / hypot(q[0], q[1], q[2], q[3]); q[0] *= l; q[1] *= l; q[2] *= l; q[3] *= l; }
}
const masaEn = (b, r, n) => { if (!b || !b.im) return 0; cx(r, n, T1); b.iinv(T1, T2); return b.im + d3(T1, T2); };
const masaGiro = (b, n) => { if (!b || !b.im) return 0; b.iinv(n, T2); return d3(n, T2); };
function empuja(b, r, n, l) { if (!b || !b.im) return; T3[0] = n[0] * l; T3[1] = n[1] * l; T3[2] = n[2] * l; const x = b.x, m = b.im; x[0] += T3[0] * m; x[1] += T3[1] * m; x[2] += T3[2] * m; cx(r, T3, T4); b.iinv(T4, T1); b.rota(T1); }
function tuerce(b, n, l) { if (!b || !b.im) return; T3[0] = n[0] * l; T3[1] = n[1] * l; T3[2] = n[2] * l; b.iinv(T3, T1); b.rota(T1); }
// corrige una distancia C a lo largo de n (de b hacia a). Devuelve el multiplicador
function pos(a, ra, b, rb, n, C, alfa) { const w = masaEn(a, ra, n) + masaEn(b, rb, n) + alfa; if (w < 1e-9) return 0; const l = -C / w; empuja(a, ra, n, l); empuja(b, rb, n, -l); return l; }
// corrige un giro d (vector) entre a y b
function ang(a, b, d, alfa) { const t = hypot(d[0], d[1], d[2]); if (t < 1e-7) return 0; N[0] = d[0] / t; N[1] = d[1] / t; N[2] = d[2] / t; const l = t / (masaGiro(a, N) + masaGiro(b, N) + alfa); tuerce(a, N, l); tuerce(b, N, -l); return l; }

export class Mundo {
  constructor() { this.c = []; this.j = []; this.h = []; this.p = []; this.pares = []; this.g = -9.81; this.roce = .75; this.golpes = []; this.t = 0; this.suelo = 0; }
  cuerpo(...a) { const c = new Cuerpo(...a); this.c.push(c); return c; }
  // junta: punto común en coordenadas del mundo de la postura inicial. tope: qué puede hacer
  //  bisagra [mín, máx] grados alrededor de x · cono: {eje:'x'|'y', g} · flex [mín, máx] alrededor de la x de a, sin ser bisagra · freno: roce de la madera
  junta(a, b, p, o = {}) { const j = { a, b, la: a.local(p), lb: b.local(p), freno: .02, muelle: 0, meta: 0, ...o, toca: 0 }; this.j.push(j); return j; }
  hilo(o) { const h = { cima: [0, 0, 0], cimaV: [0, 0, 0], largo: 1, flojo: 0, da: 0, fuerza: 0, tensa: 0, ...o }; this.h.push(h); return h; }
  contacto(b, l, r = 0, mu = 1) { this.p.push({ b, l, r, mu, toca: false, n: 0, vn: 0 }); return this.p.at(-1); }

  paso(dt) {
    const g = this.g, C = this.c; this.t += dt;
    for (const b of C) { if (!b.im) continue; const { x, v, w, q, f, t, xa, qa } = b; for (let i = 0; i < 3; i++) { xa[i] = x[i]; v[i] += dt * f[i] * b.im; } v[1] += g * dt; b.iinv(t, T1); for (let i = 0; i < 3; i++) { w[i] += T1[i] * dt; x[i] += v[i] * dt; } const s = hypot(w[0], w[1], w[2]); if (s > 60) for (let i = 0; i < 3; i++) w[i] *= 60 / s; for (let i = 0; i < 4; i++) qa[i] = q[i]; T1[0] = w[0] * dt; T1[1] = w[1] * dt; T1[2] = w[2] * dt; b.rota(T1); }
    const i2 = 1 / (dt * dt);
    for (const h of this.h) this.tiraHilo(h, i2);
    for (const j of this.j) this.une(j, i2);
    for (const r of this.pares) this.choca(r);
    for (const p of this.p) this.suela(p);
    const id = 1 / dt;
    for (const b of C) { if (!b.im) continue; const { x, v, w, q, xa, qa } = b; for (let i = 0; i < 3; i++) v[i] = (x[i] - xa[i]) * id; const a = -qa[0], c = -qa[1], d = -qa[2], e = qa[3], s = (q[3] * e - q[0] * a - q[1] * c - q[2] * d) >= 0 ? 2 * id : -2 * id; w[0] = s * (q[3] * a + q[0] * e + q[1] * d - q[2] * c); w[1] = s * (q[3] * c - q[0] * d + q[1] * e + q[2] * a); w[2] = s * (q[3] * d + q[0] * c - q[1] * a + q[2] * e); }
    // rozamientos, ya con velocidades
    for (const j of this.j) { const { a, b } = j; for (let i = 0; i < 3; i++) T5[i] = b.w[i] - a.w[i]; const l = hypot(T5[0], T5[1], T5[2]); if (l < 1e-6) continue; const n = [T5[0] / l, T5[1] / l, T5[2] / l], w = masaGiro(a, n) + masaGiro(b, n), k = min(l, (j.freno * l + j.freno * .12) * dt * w) / w; a.iinv(n, T1); b.iinv(n, T2); for (let i = 0; i < 3; i++) { a.w[i] += T1[i] * k; b.w[i] -= T2[i] * k; } }
    for (const h of this.h) if (h.fuerza > 0) { const b = h.b; b.eje(h.l, RA); b.velEn(RA, T5); const u = d3(T5, h.n) - d3(h.cimaV, h.n), l = -u * min(1, (h.amort ?? 6) * dt) / masaEn(b, RA, h.n); T3[0] = h.n[0] * l; T3[1] = h.n[1] * l; T3[2] = h.n[2] * l; for (let i = 0; i < 3; i++) b.v[i] += T3[i] * b.im; cx(RA, T3, T4); b.iinv(T4, T1); for (let i = 0; i < 3; i++) b.w[i] += T1[i]; }
    for (const p of this.p) if (p.toca && p.vn < -.35) { this.golpes.push({ b: p.b, v: -p.vn, x: p.b.punto(p.l) }); p.vn = 0; }
    const aire = 1 - .12 * dt, air2 = 1 - .5 * dt; for (const b of C) for (let i = 0; i < 3; i++) { b.v[i] *= aire; b.w[i] *= air2; }
  }
  // un hilo solo tira: si está flojo no hace nada
  tiraHilo(h, i2) { const b = h.b; b.eje(h.l, RA); for (let i = 0; i < 3; i++) N[i] = b.x[i] + RA[i] - h.cima[i]; const d = hypot(N[0], N[1], N[2]), C = d - h.largo - h.flojo; h.dist = d; if (C <= 0 || d < 1e-6) { h.fuerza = 0; h.n = h.n || [0, 1, 0]; return; } const n = h.n ||= [0, 0, 0]; for (let i = 0; i < 3; i++) n[i] = N[i] / d; const l = min(C / (masaEn(b, RA, n) + h.da * i2), (h.tope || 1e9) / i2); empuja(b, RA, n, -l); h.fuerza = l * i2; }      // tope: la fuerza de un dedo
  une(j, i2) {
    const { a, b } = j, ax = j.ax ||= [0, 0, 0], bx = j.bx ||= [0, 0, 0];
    if (j.bisagra) { a.eje([1, 0, 0], ax); b.eje([1, 0, 0], bx); cx(ax, bx, T5); ang(a, b, [T5[0], T5[1], T5[2]], 0); this.limita(j, a, b, j.bisagra[0], j.bisagra[1], i2); }
    if (j.cono) for (const c of j.cono) { const e = c.eje === 'x' ? [1, 0, 0] : c.eje === 'z' ? [0, 0, 1] : [0, 1, 0]; a.eje(e, ax); b.eje(e, bx); if (c.incl) { const q = c.incl; ax[0] = 0; ax[1] = 0; ax[2] = 0; a.eje(q, ax); } const co = d3(ax, bx), A = Math.acos(max(-1, min(1, co))), m = c.g * PI / 180; if (A > m) { cx(ax, bx, T5); const l = hypot(T5[0], T5[1], T5[2]) || 1, k = (A - m) / l; ang(a, b, [T5[0] * k, T5[1] * k, T5[2] * k], 0); j.toca = max(j.toca, A - m); } }
    if (j.flex) this.limita(j, a, b, j.flex[0], j.flex[1], i2);
    a.eje(j.la, RA); b.eje(j.lb, RB); for (let i = 0; i < 3; i++) N[i] = a.x[i] + RA[i] - b.x[i] - RB[i]; const d = hypot(N[0], N[1], N[2]); if (d > 1e-7) { const n = [N[0] / d, N[1] / d, N[2] / d]; pos(a, RA, b, RB, n, d, 0); }
  }
  // giro de b respecto de a alrededor de la x de a, entre lo y hi grados. Positivo: el extremo de abajo va hacia delante (+z)
  limita(j, a, b, lo, hi, i2) {
    const n = a.eje([1, 0, 0], P1), u = a.eje([0, -1, 0], P2), v = b.eje([0, -1, 0], [0, 0, 0]), k = d3(v, n); for (let i = 0; i < 3; i++) v[i] -= n[i] * k; const l = hypot(v[0], v[1], v[2]); if (l < .15) return; for (let i = 0; i < 3; i++) v[i] /= l;
    cx(u, v, T5); const f = -atan2(d3(T5, n), d3(u, v)), G = PI / 180; j.ang = f / G; let e = 0; if (f < lo * G) e = f - lo * G; else if (f > hi * G) e = f - hi * G;
    if (e) { const s = -e; ang(a, b, [n[0] * s, n[1] * s, n[2] * s], 0); j.toca = max(j.toca, abs(e)); }
    else if (j.muelle > 0) { const s = -(f - j.meta * G); ang(a, b, [n[0] * s, n[1] * s, n[2] * s], i2 / j.muelle); }
  }
  // esfera de un cuerpo contra una cápsula de otro
  choca(r) { const { a, b } = r; a.punto(r.la, P1); b.punto(r.l0, P2); const e = b.punto(r.l1, T5), dx = e[0] - P2[0], dy = e[1] - P2[1], dz = e[2] - P2[2], L = dx * dx + dy * dy + dz * dz, t = L ? max(0, min(1, ((P1[0] - P2[0]) * dx + (P1[1] - P2[1]) * dy + (P1[2] - P2[2]) * dz) / L)) : 0, q = [P2[0] + dx * t, P2[1] + dy * t, P2[2] + dz * t], n = [P1[0] - q[0], P1[1] - q[1], P1[2] - q[2]], d = hypot(n[0], n[1], n[2]), C = d - r.r; r.toca = C < 0; if (C >= 0 || d < 1e-6) return; for (let i = 0; i < 3; i++) { n[i] /= d; RA[i] = P1[i] - a.x[i]; RB[i] = q[i] - b.x[i]; } pos(a, [...RA], b, [...RB], n, C, 0); }
  suela(p) {
    const b = p.b; b.eje(p.l, RA); const y = b.x[1] + RA[1] - p.r - this.suelo, antes = p.toca; if (y >= 0) { p.toca = false; p.n = 0; return; } p.toca = true; RA[1] -= p.r; b.velEn(RA, T5); if (!antes) p.vn = T5[1];
    const l = pos(b, RA, null, RA, [0, 1, 0], y, 0); p.n = l; b.eje(p.l, RA); gira(b.qa, p.l, RB); const dx = b.x[0] + RA[0] - b.xa[0] - RB[0], dz = b.x[2] + RA[2] - b.xa[2] - RB[2], d = hypot(dx, dz); if (d < 1e-8) return;      // rozamiento: el punto quiere quedarse donde estaba
    const n = [dx / d, 0, dz / d]; RA[1] -= p.r; const w = masaEn(b, RA, n), lt = min(d / w, l * this.roce * p.mu * this.agarre0(d)); empuja(b, RA, n, -lt); p.res = d - lt * w;
  }
  agarre0() { return 1; }
  energia() { let e = 0; for (const b of this.c) if (b.im) { giraInv(b.q, b.w, T1); e += .5 * b.m * d3(b.v, b.v) - b.m * this.g * b.x[1]; for (let i = 0; i < 3; i++) e += .5 * T1[i] * T1[i] / b.ii[i]; } return e; }
}
