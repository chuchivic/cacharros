// ---- Motor de galaxias: núcleos con gravedad mutua (halo de Plummer) + estrellas como partículas de prueba ----
const G = 1;
function rnd() { return Math.random(); }
function gauss() { let u = 0, v = 0; while (u === 0) u = rnd(); while (v === 0) v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
function norm3(v) { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }
function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
function basis(n) { n = norm3(n); const t = Math.abs(n[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0]; const e1 = norm3(cross(n, t)); const e2 = cross(n, e1); return [e1, e2, n]; }

class Galaxies {
  constructor(cap) {
    this.cap = cap; this.n = 0; this.t = 0;
    this.pos = new Float32Array(3 * cap); this.vel = new Float32Array(3 * cap);
    this.col = new Float32Array(3 * cap); this.size = new Float32Array(cap);
    this.host = new Uint8Array(cap); this.dust = new Uint8Array(cap);
    this.cores = []; this.friction = 0.3;
  }
  clear() { this.n = 0; this.t = 0; this.cores = []; }
  // o: {m, R, p:[3], v:[3], normal:[3], spin:±1, stars, kind:'espiral'|'eliptica', hue}
  add(o) {
    const k = this.cores.length; if (k >= 8) return 0;
    const R = o.R, a = o.a || 0.2 * R, m = o.m;
    this.cores.push({ m, a, R, p: o.p.slice(), v: o.v.slice() });
    const [e1, e2, nn] = basis(o.normal || [0, 0, 1]);
    const spin = o.spin || 1;
    let N = Math.min(o.stars, this.cap - this.n);
    const ell = o.kind == 'eliptica';
    const bulgeFrac = ell ? 1 : 0.17;
    const rd = R / 3.6, pitch = 0.32, arms = o.arms || 2, phase = rnd() * 6.283;
    const warm = o.warm || 0;
    for (let s = 0; s < N; s++) {
      const i = this.n++, i3 = 3 * i;
      let x, y, z, vx, vy, vz, cr, cg, cb, sz = 1;
      if (rnd() < bulgeFrac) {
        // esfera de Plummer en equilibrio (muestreo de Aarseth et al.)
        let r;
        do { r = a / Math.sqrt(Math.pow(rnd() * 0.999 + 1e-4, -2 / 3) - 1); } while (r > (ell ? 1.0 : 0.55) * R);
        const ct = 2 * rnd() - 1, st = Math.sqrt(1 - ct * ct), ph = 6.283 * rnd();
        x = r * st * Math.cos(ph); y = r * st * Math.sin(ph); z = r * ct;
        let q, g;
        do { q = rnd(); g = 0.1 * rnd(); } while (g > q * q * Math.pow(1 - q * q, 3.5));
        const ve = Math.SQRT2 * Math.sqrt(G * m / a) * Math.pow(1 + r * r / (a * a), -0.25), v = q * ve;
        const ct2 = 2 * rnd() - 1, st2 = Math.sqrt(1 - ct2 * ct2), ph2 = 6.283 * rnd();
        vx = v * st2 * Math.cos(ph2); vy = v * st2 * Math.sin(ph2); vz = v * ct2;
        const w = 0.75 + 0.25 * rnd();
        cr = 1.0 * w; cg = (0.83 - warm * 0.1) * w; cb = (0.58 - warm * 0.15) * w; sz = 0.85;
        if (ell) { const f = Math.min(1, r / R); cr = 1 - 0.1 * f; cg = 0.78 - 0.05 * f; cb = 0.55 + 0.05 * f; cr *= w; cg *= w; cb *= w; }
        // a coordenadas del mundo (sin rotar: es esférica)
        this.pos[i3] = o.p[0] + x; this.pos[i3 + 1] = o.p[1] + y; this.pos[i3 + 2] = o.p[2] + z;
        this.vel[i3] = o.v[0] + vx; this.vel[i3 + 1] = o.v[1] + vy; this.vel[i3 + 2] = o.v[2] + vz;
      } else {
        // disco exponencial con brazos espirales
        let r; do { r = -rd * Math.log(rnd() * rnd() + 1e-9); } while (r > R || r < 0.03 * R);
        let th, inArm = rnd() < 0.62;
        if (inArm) th = phase + Math.log(r / rd + 0.3) / Math.tan(pitch) + (Math.floor(rnd() * arms)) * 6.283 / arms + gauss() * 0.22 * (0.6 + r / R);
        else th = 6.283 * rnd();
        const h = 0.025 * R * gauss() * (0.4 + 0.6 * r / R);
        const lx = r * Math.cos(th), ly = r * Math.sin(th);
        const vc = Math.sqrt(G * m * r * r / Math.pow(r * r + a * a, 1.5));
        const disp = 0.05 * vc;
        const tvx = -Math.sin(th) * vc * spin + gauss() * disp, tvy = Math.cos(th) * vc * spin + gauss() * disp, tvz = gauss() * disp * 0.5;
        x = lx * e1[0] + ly * e2[0] + h * nn[0]; y = lx * e1[1] + ly * e2[1] + h * nn[1]; z = lx * e1[2] + ly * e2[2] + h * nn[2];
        vx = tvx * e1[0] + tvy * e2[0] + tvz * nn[0]; vy = tvx * e1[1] + tvy * e2[1] + tvz * nn[1]; vz = tvx * e1[2] + tvy * e2[2] + tvz * nn[2];
        const f = r / R, w = 0.7 + 0.3 * rnd();
        // polvo: por la cara de dentro de los brazos; no brilla, tapa
        const polvo = inArm && f > 0.22 && f < 0.8 && rnd() < 0.075;
        if (polvo) { const c0 = Math.cos(0.2), s0 = Math.sin(0.2) * spin; const gx = x * nn[0] + y * nn[1] + z * nn[2]; // giro dentro del disco
          const px = lx * c0 - ly * s0, py = lx * s0 + ly * c0; x = px * e1[0] + py * e2[0] + gx * nn[0]; y = px * e1[1] + py * e2[1] + gx * nn[1]; z = px * e1[2] + py * e2[2] + gx * nn[2];
          const qx = tvx * c0 - tvy * s0, qy = tvx * s0 + tvy * c0; vx = qx * e1[0] + qy * e2[0] + tvz * nn[0]; vy = qx * e1[1] + qy * e2[1] + tvz * nn[1]; vz = qx * e1[2] + qy * e2[2] + tvz * nn[2]; }
        if (inArm && rnd() < 0.022) { cr = 1.0; cg = 0.36; cb = 0.55; sz = 2.0 + 1.3 * rnd(); }           // nebulosas H-alfa
        else if (inArm && rnd() < 0.08) { cr = 0.7; cg = 0.85; cb = 1.0; sz = 1.7; }                     // gigantes azules
        else if (inArm) { cr = (0.62 + 0.35 * (1 - f)) * w; cg = (0.72 + 0.2 * (1 - f)) * w; cb = 1.0 * w; }
        else { cr = (0.95 - 0.25 * f) * w; cg = (0.82 - 0.1 * f) * w; cb = (0.65 + 0.3 * f) * w; sz = 0.8; }
        this.pos[i3] = o.p[0] + x; this.pos[i3 + 1] = o.p[1] + y; this.pos[i3 + 2] = o.p[2] + z;
        this.vel[i3] = o.v[0] + vx; this.vel[i3 + 1] = o.v[1] + vy; this.vel[i3 + 2] = o.v[2] + vz;
        if (polvo) { this.dust[i] = 1; cr = cg = cb = 0; sz = 1; }
      }
      if (bulgeFrac == 1 || cr + cg + cb > 0) this.dust[i] = 0;
      this.col[i3] = cr; this.col[i3 + 1] = cg; this.col[i3 + 2] = cb; this.size[i] = sz; this.host[i] = k;
    }
    return N;
  }
  coreAcc(C) {
    const K = C.length, acc = C.map(() => [0, 0, 0]);
    for (let i = 0; i < K; i++) for (let j = i + 1; j < K; j++) {
      const A = C[i], B = C[j];
      const dx = B.p[0] - A.p[0], dy = B.p[1] - A.p[1], dz = B.p[2] - A.p[2];
      const e2 = 0.5 * (A.a * A.a + B.a * B.a), d2 = dx * dx + dy * dy + dz * dz;
      const inv = G / Math.pow(d2 + e2, 1.5);
      acc[i][0] += B.m * dx * inv; acc[i][1] += B.m * dy * inv; acc[i][2] += B.m * dz * inv;
      acc[j][0] -= A.m * dx * inv; acc[j][1] -= A.m * dy * inv; acc[j][2] -= A.m * dz * inv;
      // fricción dinámica: los halos que se solapan pierden velocidad relativa y acaban fusionándose
      const Rs = 0.4 * (A.R + B.R), w = Math.exp(-d2 / (Rs * Rs));
      if (w > 1e-3 && this.friction > 0) {
        const rvx = B.v[0] - A.v[0], rvy = B.v[1] - A.v[1], rvz = B.v[2] - A.v[2];
        const f = this.friction * w / (A.m + B.m) * 1.0;
        acc[i][0] += f * B.m * rvx; acc[i][1] += f * B.m * rvy; acc[i][2] += f * B.m * rvz;
        acc[j][0] -= f * A.m * rvx; acc[j][1] -= f * A.m * rvy; acc[j][2] -= f * A.m * rvz;
      }
    }
    return acc;
  }
  step(dt) {
    const C = this.cores, K = C.length, h = dt / 2;
    for (const c of C) { c.p[0] += c.v[0] * h; c.p[1] += c.v[1] * h; c.p[2] += c.v[2] * h; }
    const acc = this.coreAcc(C);
    for (let k = 0; k < K; k++) { const c = C[k]; c.v[0] += acc[k][0] * dt; c.v[1] += acc[k][1] * dt; c.v[2] += acc[k][2] * dt; }
    // estrellas: deriva-impulso-deriva con los núcleos en el punto medio
    const { pos, vel, n } = this;
    const cx = new Float64Array(K), cy = new Float64Array(K), cz = new Float64Array(K), cm = new Float64Array(K), ca = new Float64Array(K);
    for (let k = 0; k < K; k++) { cx[k] = C[k].p[0]; cy[k] = C[k].p[1]; cz[k] = C[k].p[2]; cm[k] = G * C[k].m * dt; ca[k] = C[k].a * C[k].a; }
    for (let i = 0; i < n; i++) {
      const i3 = 3 * i;
      let x = pos[i3] + vel[i3] * h, y = pos[i3 + 1] + vel[i3 + 1] * h, z = pos[i3 + 2] + vel[i3 + 2] * h;
      let vx = vel[i3], vy = vel[i3 + 1], vz = vel[i3 + 2];
      for (let k = 0; k < K; k++) {
        const dx = cx[k] - x, dy = cy[k] - y, dz = cz[k] - z, d2 = dx * dx + dy * dy + dz * dz + ca[k];
        const s = cm[k] / (d2 * Math.sqrt(d2));
        vx += dx * s; vy += dy * s; vz += dz * s;
      }
      vel[i3] = vx; vel[i3 + 1] = vy; vel[i3 + 2] = vz;
      pos[i3] = x + vx * h; pos[i3 + 1] = y + vy * h; pos[i3 + 2] = z + vz * h;
    }
    for (const c of C) { c.p[0] += c.v[0] * h; c.p[1] += c.v[1] * h; c.p[2] += c.v[2] * h; }
    this.t += dt;
  }
  com() { let M = 0, x = 0, y = 0, z = 0; for (const c of this.cores) { M += c.m; x += c.m * c.p[0]; y += c.m * c.p[1]; z += c.m * c.p[2]; } return M ? [x / M, y / M, z / M] : [0, 0, 0]; }
  // trayectoria prevista de los núcleos (para el modo lanzar)
  predict(extra, steps, dt) {
    const C = this.cores.map(c => ({ m: c.m, a: c.a, R: c.R, p: c.p.slice(), v: c.v.slice() }));
    if (extra) C.push({ m: extra.m, a: extra.a, R: extra.R, p: extra.p.slice(), v: extra.v.slice() });
    const out = [];
    for (let s = 0; s < steps; s++) {
      const h = dt / 2;
      for (const c of C) { c.p[0] += c.v[0] * h; c.p[1] += c.v[1] * h; c.p[2] += c.v[2] * h; }
      const acc = this.coreAcc(C);
      C.forEach((c, k) => { c.v[0] += acc[k][0] * dt; c.v[1] += acc[k][1] * dt; c.v[2] += acc[k][2] * dt; c.p[0] += c.v[0] * h; c.p[1] += c.v[1] * h; c.p[2] += c.v[2] * h; });
      const L = C[C.length - 1]; out.push(L.p[0], L.p[1], L.p[2]);
    }
    return out;
  }
}

// órbita parabólica relativa: devuelve posiciones y velocidades de dos cuerpos
function encounter(m1, m2, q, r0, tilt) {
  const mu = G * (m1 + m2);
  const cf = Math.max(-0.999, 2 * q / r0 - 1), f = -Math.acos(cf);
  const h = Math.sqrt(2 * mu * q), v2 = 2 * mu / r0, vt = h / r0, vr = -Math.sqrt(Math.max(0, v2 - vt * vt));
  const rx = r0 * Math.cos(f), ry = r0 * Math.sin(f);
  const rh = [Math.cos(f), Math.sin(f)], th = [-Math.sin(f), Math.cos(f)];
  const vx = vr * rh[0] + vt * th[0], vy = vr * rh[1] + vt * th[1];
  const M = m1 + m2, s1 = -m2 / M, s2 = m1 / M;
  const c = Math.cos(tilt || 0), s = Math.sin(tilt || 0);
  const rot = (x, y) => [x, y * c, y * s];
  return { p1: rot(rx * s1, ry * s1), v1: rot(vx * s1, vy * s1), p2: rot(rx * s2, ry * s2), v2: rot(vx * s2, vy * s2) };
}
const deg = d => d * Math.PI / 180;
const dirFrom = (inc, az) => [Math.sin(deg(inc)) * Math.cos(deg(az)), Math.sin(deg(inc)) * Math.sin(deg(az)), Math.cos(deg(inc))];

const SCENES = {
  antenas: { corto: 'Antenas', cat: 'NGC 4038 y 4039', name: 'Las Antenas', info: 'Dos espirales iguales en órbita directa: tras el primer paso lanzan dos colas largas, como NGC 4038/39.', build(g, N) {
    const e = encounter(1, 1, 1.1, 7, 0);
    g.add({ m: 1, R: 1.25, p: e.p1, v: e.v1, normal: dirFrom(20, 90), spin: 1, stars: N / 2 });
    g.add({ m: 1, R: 1.25, p: e.p2, v: e.v2, normal: dirFrom(55, -40), spin: 1, stars: N / 2, warm: 0.4 });
  } },
  ratones: { corto: 'Ratones', cat: 'NGC 4676', name: 'Los Ratones', info: 'Una galaxia de frente y otra de canto pasan rozándose: quedan dos colas finas y rectas, como NGC 4676.', build(g, N) {
    const e = encounter(1, 1, 1.5, 7, 0);
    g.add({ m: 1, R: 1.2, p: e.p1, v: e.v1, normal: dirFrom(10, 0), spin: 1, stars: N / 2 });
    g.add({ m: 1, R: 1.2, p: e.p2, v: e.v2, normal: dirFrom(80, 30), spin: 1, stars: N / 2, warm: 0.5 });
  } },
  rueda: { corto: 'Rueda', cat: 'como ESO 350-40', name: 'Rueda de carro', info: 'Una galaxia pequeña atraviesa el centro de un disco: la sacudida lanza una onda en anillo hacia fuera.', build(g, N) {
    g.add({ m: 1, R: 1.4, p: [0, 0, 0], v: [0, 0, 0.55 * 0.35], normal: [0, 0, 1], spin: 1, stars: Math.round(N * 0.85), arms: 2 });
    g.add({ m: 0.35, R: 0.35, a: 0.09, p: [0.08, 0.04, 4.2], v: [0, 0, -0.55], kind: 'eliptica', stars: Math.round(N * 0.15) });
  } },
  andromeda: { corto: 'Andrómeda', cat: 'M31 y la nuestra', name: 'Vía Láctea y Andrómeda', info: 'Una recreación aproximada del choque previsto dentro de unos 4.500 millones de años: dos pasos y una fusión final.', build(g, N) {
    const e = encounter(1, 1.4, 0.9, 8, deg(25));
    g.add({ m: 1, R: 1.2, p: e.p1, v: e.v1, normal: dirFrom(35, 120), spin: 1, stars: Math.round(N * 0.42) });
    g.add({ m: 1.4, R: 1.55, p: e.p2, v: e.v2, normal: dirFrom(70, -20), spin: -1, stars: Math.round(N * 0.58), warm: 0.3, arms: 2 });
  } },
  satelite: { corto: 'Satélite', cat: 'una corriente de estrellas', name: 'Satélite devorado', info: 'Una galaxia enana en órbita excéntrica pierde estrellas en cada paso y deja una corriente que rodea a la grande.', build(g, N) {
    g.add({ m: 1, R: 1.3, p: [0, 0, 0], v: [0, -0.06 * 0.45, 0], normal: [0, 0, 1], spin: 1, stars: Math.round(N * 0.72) });
    g.add({ m: 0.06, R: 0.3, a: 0.07, p: [2.6, 0, 0.7], v: [0, 0.45, 0.1], kind: 'eliptica', stars: Math.round(N * 0.28) });
  } },
  grupo: { corto: 'Grupo', cat: 'como el Quinteto de Stephan', name: 'Grupo compacto', info: 'Cuatro galaxias ligadas por la gravedad se rozan una y otra vez hasta acabar en una sola, como el Quinteto de Stephan.', build(g, N) {
    const P = [[1.6, 0.3, 0], [-1.3, 1.2, 0.4], [-0.4, -1.6, -0.5], [0.3, 0.2, 1.7]];
    const V = [[-0.05, 0.38, 0.05], [-0.3, -0.18, -0.08], [0.34, -0.05, 0.1], [0.02, -0.15, -0.07]];
    P.forEach((p, i) => g.add({ m: 0.5, R: 0.65, p, v: V[i], normal: dirFrom(20 + 40 * i, 70 * i), spin: i % 2 ? -1 : 1, stars: N / 4, warm: i * 0.15, kind: i == 3 ? 'eliptica' : 'espiral' }));
  } }
};
