// Lo que vuela: tiro, rebotes y con qué se choca. Sin dibujo, para poder probarlo aparte.
export const G = 11, DT = 1 / 240, ALZA = 42 * Math.PI / 180, V0 = 40, V1 = 540; // velocidad al cuadrado: así el alcance crece parecido en cada centímetro de tirón

export const COSAS = {
  naranja:  { nombre: 'Naranja',  plural: 'naranjas',  r: .27, bota: .42, frena: .5,  brio: 1 },
  balon:    { nombre: 'Balón',    plural: 'balones',   r: .32, bota: .8,  frena: .12, brio: 1 },
  sandia:   { nombre: 'Sandía',   plural: 'sandías',   r: .37, bota: 0,   frena: 1,   brio: .9, revienta: 3.1 },
  cacerola: { nombre: 'Cacerola', plural: 'cacerolas', r: .3,  bota: .5,  frena: .42, brio: .96, ruido: 1.7 },
};

export const rumbo = a => [Math.sin(a) * Math.cos(ALZA), Math.sin(ALZA), -Math.cos(a) * Math.cos(ALZA)];
export const brio = (t, cosa) => Math.sqrt(V0 + (V1 - V0) * t ** 1.4) * COSAS[cosa].brio;

export const lanza = (cosa, p, v) => ({ cosa, p: [...p], v: [...v], r: COSAS[cosa].r, t: 0, quieto: 0, vivo: true, gira: [Math.random() * 8 - 4, Math.random() * 4, Math.random() * 8 - 4], golpes: 0, tocados: new Set(), cerca: 1e9 });

// mundo: { cajas:[{a,b,casa,campana}], platos:[{c,n,r,casa}], botes:[{c,r,h,casa,caido}], ventanas:[{x,y,z,w,h,casa}] }
// Devuelve lo que ha pasado en este pasito: [{ que, casa, p, fuerza, centro }]
export function pasito(B, M, dt = DT) {
  const { p, v, r } = B, C = COSAS[B.cosa], ev = [];
  B.t += dt; v[1] -= G * dt;
  for (let d = 0; d < 3; d++) p[d] += v[d] * dt;
  for (const D of M.platos) { // la diana perdona: cuenta un poco más grande de lo que se ve
    const R = D.r * 1.15 + r * .7;
    const dx = p[0] - D.c[0], dy = p[1] - D.c[1], dz = p[2] - D.c[2], n = D.n, h = dx * n[0] + dy * n[1] + dz * n[2];
    const lejos = Math.sqrt(dx * dx + dy * dy + dz * dz); if (lejos - D.r < B.cerca && !B.golpes) { B.cerca = lejos - D.r; B.casi = D.casa; }
    if (lejos > R + r) continue;
    const ro = Math.sqrt(Math.max(0, lejos * lejos - h * h)), vn = v[0] * n[0] + v[1] * n[1] + v[2] * n[2], s = h >= 0 ? 1 : -1;
    if (Math.abs(h) > r || ro > R || vn * s >= 0) continue;
    for (let d = 0; d < 3; d++) { p[d] += n[d] * (s * r - h); v[d] -= n[d] * vn * (1.25 + C.bota * .5); }
    B.golpes++; ev.push({ que: 'plato', plato: D, casa: D.casa, p: [...p], fuerza: Math.abs(vn), centro: s > 0 && ro < D.r * .5 });
  }
  for (const D of M.botes) {
    if (D.caido) continue;
    const dx = p[0] - D.c[0], dz = p[2] - D.c[2], l = Math.hypot(dx, dz), y = p[1] - D.c[1];
    if (l > D.r + r || y < -r || y > D.h + r) continue;
    const k = 1 / (l || 1), vn = (v[0] * dx + v[2] * dz) * k; D.caido = true; D.hacia = [v[0], v[2]];
    if (vn < 0) { v[0] -= dx * k * vn * 1.4; v[2] -= dz * k * vn * 1.4; }
    B.golpes++; ev.push({ que: 'bote', bote: D, casa: D.casa, p: [...p], fuerza: Math.hypot(...v) + 3 });
  }
  let apoyado = false;
  for (const K of M.cajas) {
    if (p[0] < K.a[0] - r || p[0] > K.b[0] + r || p[1] < K.a[1] - r || p[1] > K.b[1] + r || p[2] < K.a[2] - r || p[2] > K.b[2] + r) continue;
    let n = null, pen = 0;
    const q = [0, 1, 2].map(d => Math.max(K.a[d], Math.min(K.b[d], p[d]))), e = [p[0] - q[0], p[1] - q[1], p[2] - q[2]], l = Math.hypot(...e);
    if (l > r) continue;
    if (l > 1e-6) { n = e.map(x => x / l); pen = r - l; }
    else { // dentro: sale por la cara más cercana, sin contar la de abajo
      const o = [[p[0] - K.a[0], [-1, 0, 0]], [K.b[0] - p[0], [1, 0, 0]], [K.b[1] - p[1], [0, 1, 0]], [K.b[2] - p[2], [0, 0, 1]]].sort((x, y) => x[0] - y[0])[0]; n = o[1]; pen = o[0] + r;
    }
    const vn = v[0] * n[0] + v[1] * n[1] + v[2] * n[2];
    for (let d = 0; d < 3; d++) p[d] += n[d] * pen;
    if (n[1] > .7) apoyado = true;
    if (vn >= 0) continue;
    const f = -vn, bota = f > 1.1 ? C.bota : 0, roce = f > 1.1 ? C.frena * .35 : 0;
    for (let d = 0; d < 3; d++) { const tg = v[d] - n[d] * vn; v[d] = tg * (1 - roce) - n[d] * vn * bota; }
    if (f > 1.1) {
      const E = { que: K.campana ? 'campana' : 'pared', casa: K.casa, p: q, fuerza: f, n };
      if (n[2] > .7) for (const W of M.ventanas) if (W.casa == K.casa && Math.abs(q[0] - W.x) < W.w / 2 + .12 && Math.abs(q[1] - W.y) < W.h / 2 + .12) E.que = 'persiana';
      B.golpes++; ev.push(E);
    }
  }
  if (apoyado) { // las azoteas tienen caída hacia delante, para el agua. Y para los balones
    v[2] += 2.1 * dt; const k = Math.exp(-C.frena * 1.5 * dt); v[0] *= k; v[2] *= k;
  }
  B.quieto = Math.hypot(...v) < .5 && apoyado ? B.quieto + dt : 0;
  if (p[1] < -11 || B.t > 9 || B.quieto > .5 || p[2] < -75) { B.vivo = false; ev.push({ que: 'fin', p: [...p] }); }
  return ev;
}
