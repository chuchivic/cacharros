// Fluido 3D de partículas (FLIP/APIC en rejilla MAC) en WebGPU: sólo cómputo, no dibuja nada.
// Viene de un prototipo ya borrado (ver ../LABORATORIO-notas.md), con una rejilla genérica que sirve para las tres escenas de Oleaje.
// Todo va en celdas dentro del shader; Fluido.crear() recibe el dominio ya convertido (ver agua3d.js).
// Cada fotograma devuelve, de forma asíncrona, un campo 2D (altura, velocidad y espuma de la superficie) y la lista de partículas despegadas del agua.
const NOLA = 10;   // trenes de olas de entrada
const FLUIDO_WGSL = /* wgsl */`
struct Part { pos: vec4f, vel: vec4f, cx: vec4f, cy: vec4f, cz: vec4f };   // pos.w: 0 en la rejilla, −2 en el aire por fuera de la rejilla; vel.w: número fijo de la partícula (0–4095); cx.w: espuma
struct Par {
  g: vec4u,    // celdas x, y, z; nº de partículas
  d: vec4u,    // nodos x, y, z; total
  s: vec4f,    // dt, |g| en celdas/s², mezcla FLIP, aceleración (en g) donde nace la espuma
  e: vec4f,    // corrección de densidad (1/s), partículas por celda, tope de altura de las olas de entrada (celdas), vida de la espuma (s)
  ge: vec4f,   // gravedad efectiva (celdas/s²); w = escena: 0 rocas, 1 piscina, 2 mar abierto
  m: vec4f,    // nivel del agua en reposo, borde del vaso, suelo donde se recicla lo derramado, tamaño de la celda (m)
  z: vec4f,    // entrada de olas por +x y +z: coordenada donde empieza y donde es total (la misma en los dos lados), ritmo (1/s), profundidad
  q: vec4f,    // esponja: ancho (celdas), ritmo (1/s); nº de impulsos, nº de frentes
  t: vec4f,    // tiempo, semilla; bajío: z donde las olas de entrada aún no existen y donde ya son enteras
  r: vec4f,    // corriente de retorno en la entrada (celdas/s): la que compensa el arrastre de las olas (x, z) y la corrección medida en cada lado (+x, +z)
  wa: array<vec4f, ${NOLA}>,   // olas de entrada: kx, kz, amplitud, fase (ya con −ωt)
  wb: array<vec4f, ${NOLA}>,   // ω/senh(kH), k, dirección x, dirección z
  im: array<vec4f, 16>,  // impulsos: (x, y, z, radio) (velocidad que se suma, 0)
  fr: array<vec4f, 12>,  // frentes de rompiente: (cx, cz, dx, dz) (medio largo, medio ancho, velocidad, fuerza 1/s) (grueso de la capa, subida, 0, 0)
};
@group(0) @binding(0) var<uniform> P: Par;
@group(0) @binding(1) var<storage, read_write> parts: array<Part>;
@group(0) @binding(2) var<storage, read_write> acc: array<atomic<i32>>;      // 6 por nodo: (momento, peso) × (u, v, w)
@group(0) @binding(3) var<storage, read_write> marker: array<atomic<u32>>;
@group(0) @binding(4) var<storage, read_write> grid: array<vec4f>;           // velocidad en las caras; w = densidad relativa en (x+½, y, z+½)
@group(0) @binding(5) var<storage, read_write> gridOld: array<vec4f>;        // velocidad antes de las fuerzas; w = densidad suavizada
@group(0) @binding(6) var<storage, read_write> ctype: array<u32>;            // 0 aire, 1 fluido, 2 sólido
@group(0) @binding(7) var<storage, read> sol: array<u32>;                    // 1 = celda sólida (fijo por escena)
@group(0) @binding(8) var<storage, read_write> pr: array<f32>;
@group(0) @binding(9) var<storage, read> terr: array<f32>;                   // altura del suelo en los nodos (x, z)
@group(0) @binding(11) var<storage, read_write> coef: array<vec2f>;          // (1/nº de vecinos no sólidos, rhs/nº); (0,0) si no es fluido
@group(0) @binding(15) var<storage, read_write> partsB: array<Part>;
@group(0) @binding(16) var<storage, read_write> cellCnt: array<atomic<u32>>;
@group(0) @binding(17) var<storage, read_write> cellStart: array<u32>;
@group(0) @binding(18) var<storage, read_write> rank: array<u32>;
@group(0) @binding(20) var<storage, read_write> campo: array<vec4f>;         // por columna: altura (celdas; −1000 = seca), vx, vz, espuma
@group(0) @binding(21) var<storage, read_write> colF: array<atomic<i32>>;    // por columna: suma de espuma, suma de pesos
@group(0) @binding(22) var<storage, read_write> cab: array<atomic<u32>>;     // [0] = nº de partículas despegadas
@group(0) @binding(23) var<storage, read_write> lista: array<vec4f>;         // despegadas: (posición, densidad) (velocidad, número + espuma·0,98)

override TK: u32 = 4u;
override TOPE: u32 = 24000u;
const FP: f32 = 16384.0;
const SECA: f32 = -1000.0;

fn nid(x: u32, y: u32, z: u32) -> u32 { return x + P.d.x * (y + P.d.y * z); }
fn pcg(v: u32) -> u32 { let s = v * 747796405u + 2891336453u; let w = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u; return (w >> 22u) ^ w; }
fn azar3(i: u32) -> vec3f { let a = pcg(i ^ bitcast<u32>(P.t.y)); let b = pcg(a); let c = pcg(b); return vec3f(f32(a), f32(b), f32(c)) / 4294967296.0; }
fn terrH(x: f32, z: f32) -> vec3f {     // altura y gradiente, bilineal
  let px = clamp(x, 0.0, f32(P.g.x) - 0.001);
  let pz = clamp(z, 0.0, f32(P.g.z) - 0.001);
  let i = u32(px); let k = u32(pz);
  let fx = px - f32(i); let fz = pz - f32(k);
  let b = i + P.d.x * k;
  let h00 = terr[b]; let h10 = terr[b + 1u]; let h01 = terr[b + P.d.x]; let h11 = terr[b + P.d.x + 1u];
  let a0 = mix(h00, h10, fx); let a1 = mix(h01, h11, fx);
  return vec3f(mix(a0, a1, fz), mix(h10 - h00, h11 - h01, fz), a1 - a0);
}
fn esSolida(c: vec3i) -> bool {
  if (any(c < vec3i(0)) || any(c >= vec3i(P.g.xyz))) { return true; }
  return sol[nid(u32(c.x), u32(c.y), u32(c.z))] == 1u;
}
fn compOff(c: u32) -> vec3f {
  if (c == 0u) { return vec3f(0.0, 0.5, 0.5); }
  if (c == 1u) { return vec3f(0.5, 0.0, 0.5); }
  return vec3f(0.5, 0.5, 0.0);
}
fn rowOf(p: Part, c: u32) -> vec3f { if (c == 0u) { return p.cx.xyz; } if (c == 1u) { return p.cy.xyz; } return p.cz.xyz; }

// Entrada de olas en L por los dos lados abiertos (+x, +z): cuánto manda cada uno. Ahí el agua se lleva hacia la ola que toca, lo que
// a la vez hace entrar las olas y absorbe las que vuelven rebotadas
fn lados(p: vec3f) -> vec2f { return select(vec2f(0.0), smoothstep(vec2f(P.z.x), vec2f(P.z.y), p.xz), P.ge.w < 0.5); }
fn pesoEntrada(p: vec3f) -> f32 { let l = lados(p); return max(l.x, l.y); }
// olas de entrada (teoría lineal a profundidad finita): velocidad y altura
fn ola(p: vec3f, l: vec2f) -> vec4f {
  let H = P.z.w;
  let s = clamp(p.y - (P.m.x - H), 0.0, H * 1.15);
  var r = vec4f(0.0);
  let m = max(max(l.x, l.y), 1e-4);
  for (var i = 0u; i < ${NOLA}u; i++) {
    let a = P.wa[i]; let b = P.wb[i];
    // cada tren entra sólo por los lados por los que viene de fuera; en el otro, se le deja salir
    let e = l * smoothstep(vec2f(0.0), vec2f(0.2), -b.zw);
    let q = a.z * max(e.x, e.y) / m;
    if (q == 0.0) { continue; }
    let f = a.x * p.x + a.y * p.z + a.w;
    let ex = exp(b.y * s); let ch = 0.5 * (ex + 1.0 / ex); let sh = 0.5 * (ex - 1.0 / ex);
    let sf = sin(f); let aw = q * b.x;
    r += vec4f(b.z * aw * ch * sf, -aw * sh * cos(f), b.w * aw * ch * sf, q * sf);
  }
  r *= smoothstep(P.t.z, P.t.w, p.z);          // sobre el bajío del fondo de la cala no caben: han roto antes
  let t = r.w / P.e.z;                          // cuando muchas crestas coinciden, tope suave
  return r * pow(1.0 + t * t * t * t, -0.25);
}
// esponja: amortigua las ondas junto a los bordes abiertos para que no reboten
fn esponja(p: vec3f) -> f32 {
  if (P.q.x <= 0.0) { return 0.0; }
  var e = min(p.x, p.z);                        // en las rocas, +x y +z son la entrada de olas, que ya absorbe
  if (P.ge.w > 1.5) { e = min(e, min(f32(P.g.x) - p.x, f32(P.g.z) - p.z)); }
  let k = 1.0 - clamp((e - 1.0) / P.q.x, 0.0, 1.0);
  return k * k;
}

// ---- orden de las partículas por celda (cada pocos pasos, para que la memoria vaya seguida) ----
fn celda(p: vec4f) -> u32 { let c = vec3u(clamp(p.xyz, vec3f(0.0), vec3f(P.g.xyz) - vec3f(0.5))); return nid(c.x, c.y, c.z); }
@compute @workgroup_size(64)
fn sort_count(@builtin(global_invocation_id) gid: vec3u) {
  let i = gid.x; if (i >= P.g.w) { return; }
  rank[i] = atomicAdd(&cellCnt[celda(parts[i].pos)], 1u);
}
var<workgroup> wsum: array<u32, 256>;
@compute @workgroup_size(256)
fn sort_scan(@builtin(local_invocation_index) t: u32) {
  let total = P.d.w; let chunk = (total + 255u) / 256u;
  let lo = min(t * chunk, total); let hi = min(lo + chunk, total);
  var s = 0u;
  for (var j = lo; j < hi; j++) { s += atomicLoad(&cellCnt[j]); }
  wsum[t] = s;
  workgroupBarrier();
  for (var off = 1u; off < 256u; off = off << 1u) {
    var v = 0u;
    if (t >= off) { v = wsum[t - off]; }
    workgroupBarrier();
    wsum[t] += v;
    workgroupBarrier();
  }
  var run = wsum[t] - s;
  for (var j = lo; j < hi; j++) { let c = atomicLoad(&cellCnt[j]); cellStart[j] = run; run += c; }
}
@compute @workgroup_size(64)
fn sort_scatter(@builtin(global_invocation_id) gid: vec3u) {
  let i = gid.x; if (i >= P.g.w) { return; }
  let pa = parts[i];
  partsB[cellStart[celda(pa.pos)] + rank[i]] = pa;
}

// ---- partículas → rejilla ----
@compute @workgroup_size(64)
fn p2g(@builtin(global_invocation_id) gid: vec3u) {
  let i = gid.x; if (i >= P.g.w) { return; }
  let pa = parts[i];
  if (pa.pos.w < 0.0) { return; }
  let xp = pa.pos.xyz;
  let cell = vec3u(floor(xp));
  atomicAdd(&marker[nid(cell.x, cell.y, cell.z)], 1u);
  for (var c = 0u; c < 3u; c++) {
    let off = compOff(c);
    let q = xp - off;
    let b = vec3u(floor(q));
    let f = q - vec3f(b);
    let row = rowOf(pa, c);
    let vc = pa.vel[c];
    for (var k = 0u; k < 8u; k++) {
      let o = vec3u(k & 1u, (k >> 1u) & 1u, k >> 2u);
      let w3 = mix(vec3f(1.0) - f, f, vec3f(o));
      let w = w3.x * w3.y * w3.z;
      let np = b + o;
      let base = nid(np.x, np.y, np.z) * 6u + c * 2u;
      atomicAdd(&acc[base], i32(round((vc + dot(row, vec3f(np) + off - xp)) * w * FP)));
      atomicAdd(&acc[base + 1u], i32(round(w * FP)));
    }
  }
}

@compute @workgroup_size(8, 4, 2)
fn grid_update(@builtin(global_invocation_id) id: vec3u) {
  if (any(id >= P.d.xyz)) { return; }
  let n = nid(id.x, id.y, id.z);
  let dt = P.s.x;
  var v = vec3f(0.0); var v0 = vec3f(0.0);
  var dens = 0.0; var rv = 0.0;
  let gdt = P.ge.xyz * dt;
  let ip = vec3f(id);
  let la = lados(ip); let pe = max(la.x, la.y);
  let es = esponja(ip);
  var wv = vec4f(0.0);
  var ret = vec3f(0.0);
  if (pe > 0.0) { wv = ola(ip, la); let b = smoothstep(P.t.z, P.t.w, ip.z); ret = vec3f(P.r.x * b * b + P.r.z * la.x, 0.0, P.r.y * b * b + P.r.w * la.y); }
  for (var c = 0u; c < 3u; c++) {
    let m = atomicLoad(&acc[n * 6u + c * 2u]);
    let w = f32(atomicLoad(&acc[n * 6u + c * 2u + 1u])) / FP;
    atomicStore(&acc[n * 6u + c * 2u], 0);
    atomicStore(&acc[n * 6u + c * 2u + 1u], 0);
    dens += w / 3.0;
    if (c == 1u) { rv = w / P.e.y; }
    if (w <= 0.0) { continue; }
    v0[c] = f32(m) / (FP * w);
    var x = v0[c] + gdt[c];
    let pc = ip + compOff(c);
    // tocar el agua, lluvia: empujón gaussiano
    for (var k = 0u; k < u32(P.q.z); k++) {
      let a = P.im[k * 2u]; let r = (pc - a.xyz) / a.w; let r2 = dot(r, r);
      if (r2 < 6.0) { x += P.im[k * 2u + 1u][c] * exp(-r2); }
    }
    // frentes de rompiente: una capa de la superficie que corre más que la ola y vuelca por delante
    for (var k = 0u; k < u32(P.q.w); k++) {
      let a = P.fr[k * 3u]; let b = P.fr[k * 3u + 1u]; let d = P.fr[k * 3u + 2u];
      let r = pc.xz - a.xy;
      let lat = abs(dot(r, vec2f(-a.w, a.z)));
      if (lat > b.x) { continue; }
      let al = dot(r, a.zw) + 0.25 * lat * lat / b.x;       // línea del frente algo curvada, con las puntas atrasadas
      if (abs(al) > b.y * 2.5) { continue; }
      let m = exp(-al * al / (b.y * b.y)) * (1.0 - smoothstep(0.35, 1.0, lat / b.x)) * clamp((pc.y - (P.m.x - d.x)) / d.x, 0.0, 1.0);
      let tgt = vec3f(a.z * b.z, d.y, a.w * b.z);
      x = mix(x, tgt[c] + gdt[c], clamp(b.w * dt, 0.0, 0.6) * m);
    }
    // la gravedad ya está sumada, así que el objetivo la lleva también: si no, se anularía y el reposo sería inestable
    if (pe > 0.0) {
      let k = clamp(dt * P.z.z, 0.0, 1.0) * pe;
      if (pc.y <= P.m.x + wv.w + 0.5) { x = mix(x, wv[c] + gdt[c] + ret[c], k); } else { x = mix(x, gdt[c], 0.5 * k); }
    }
    if (es > 0.0) { x = mix(x, gdt[c], clamp(dt * P.q.y, 0.0, 1.0) * es * (1.0 - pe)); }
    v[c] = x;
  }
  let ic = vec3i(id);
  let aqui = esSolida(ic);
  ctype[n] = select(select(0u, 1u, atomicLoad(&marker[n]) > 0u), 2u, aqui);
  atomicStore(&marker[n], 0u);
  let bajoOla = P.ge.w < 0.5 && ip.y + 0.5 <= P.m.x + wv.w + 0.5;     // en las dos paredes abiertas de las rocas entran y salen las olas
  if (aqui || esSolida(ic - vec3i(1, 0, 0))) {
    let vw = select(0.0, wv.x, bajoOla && id.x == P.g.x - 1u && !esSolida(ic - vec3i(1, 0, 0)));
    v.x = vw; v0.x = vw;
  }
  if (aqui || esSolida(ic - vec3i(0, 1, 0))) { v.y = 0.0; v0.y = 0.0; }
  if (aqui || esSolida(ic - vec3i(0, 0, 1))) {
    let vw = select(0.0, wv.z, bajoOla && id.z == P.g.z - 1u && !esSolida(ic - vec3i(0, 0, 1)));
    v.z = vw; v0.z = vw;
  }
  grid[n] = vec4f(v, rv);
  gridOld[n] = vec4f(v0, dens);
}

// ---- presión ----
@compute @workgroup_size(8, 4, 2)
fn divergence(@builtin(global_invocation_id) id: vec3u) {
  if (any(id >= P.g.xyz)) { return; }
  let n = nid(id.x, id.y, id.z);
  if (ctype[n] != 1u) { coef[n] = vec2f(0.0); pr[n] = 0.0; return; }
  let sy = P.d.x; let sz = P.d.x * P.d.y;
  var d = grid[n + 1u].x - grid[n].x + grid[n + sy].y - grid[n].y + grid[n + sz].z - grid[n].z;
  var rho = 0.0;
  for (var k = 0u; k < 8u; k++) { rho += gridOld[n + (k & 1u) + ((k >> 1u) & 1u) * sy + (k >> 2u) * sz].w; }
  d -= P.e.x * clamp(rho / (8.0 * P.e.y) - 1.0, 0.0, 0.5);     // más partículas que en reposo: se pide expansión
  var cnt = 0.0;
  if (id.x > 0u) { cnt += f32(ctype[n - 1u] != 2u); }
  if (id.y > 0u) { cnt += f32(ctype[n - sy] != 2u); }
  if (id.z > 0u) { cnt += f32(ctype[n - sz] != 2u); }
  cnt += f32(ctype[n + 1u] != 2u) + f32(ctype[n + sy] != 2u) + f32(ctype[n + sz] != 2u);
  let ic = select(0.0, 1.0 / cnt, cnt > 0.0);
  coef[n] = vec2f(ic, d / P.s.x * ic);
}
// Gauss-Seidel rojo-negro por teselas 8×8×4 con halo de 1 en memoria compartida: TK iteraciones por pasada
var<workgroup> sp: array<f32, 600>;
var<workgroup> sc: array<vec2f, 600>;
@compute @workgroup_size(8, 8, 4)
fn press_tile(@builtin(workgroup_id) wg: vec3u, @builtin(local_invocation_id) li: vec3u, @builtin(local_invocation_index) lidx: u32) {
  let o = vec3i(wg * vec3u(8u, 8u, 4u)) - vec3i(1);
  let D = vec3i(P.d.xyz);
  for (var e = lidx; e < 600u; e += 256u) {
    let g = o + vec3i(i32(e % 10u), i32((e / 10u) % 10u), i32(e / 100u));
    var p = 0.0; var c = vec2f(0.0);
    if (all(g >= vec3i(0)) && all(g < D)) { let n = nid(u32(g.x), u32(g.y), u32(g.z)); p = pr[n]; c = coef[n]; }
    sp[e] = p; sc[e] = c;
  }
  workgroupBarrier();
  let me = (li.x + 1u) + 10u * ((li.y + 1u) + 10u * (li.z + 1u));
  let gp = o + vec3i(li) + vec3i(1);
  let par = u32(gp.x + gp.y + gp.z) & 1u;
  let cc = sc[me];
  for (var k = 0u; k < TK; k++) {
    for (var cl = 0u; cl < 2u; cl++) {
      if (par == cl && cc.x != 0.0) { sp[me] = (sp[me - 1u] + sp[me + 1u] + sp[me - 10u] + sp[me + 10u] + sp[me - 100u] + sp[me + 100u]) * cc.x - cc.y; }
      workgroupBarrier();
    }
  }
  if (cc.x != 0.0) { pr[nid(u32(gp.x), u32(gp.y), u32(gp.z))] = sp[me]; }
}
fn pv(n: u32) -> f32 { return select(0.0, pr[n], ctype[n] == 1u); }
@compute @workgroup_size(8, 4, 2)
fn project(@builtin(global_invocation_id) id: vec3u) {
  if (any(id >= P.d.xyz)) { return; }
  let n = nid(id.x, id.y, id.z);
  let t = ctype[n];
  var g = grid[n];
  if (t != 2u) {      // las caras contra sólido conservan lo que puso grid_update (0 o la velocidad de la ola de entrada)
    let st = vec3u(1u, P.d.x, P.d.x * P.d.y);
    for (var c = 0u; c < 3u; c++) {
      if (id[c] == 0u) { continue; }
      let ta = ctype[n - st[c]];
      if (ta != 2u && (ta == 1u || t == 1u)) { g[c] -= P.s.x * (pv(n) - pv(n - st[c])); }
    }
  }
  grid[n] = g;
}

// ---- rejilla → partículas ----
// una partícula que se pierde (derramada fuera de la piscina, parada en lo alto del acantilado) vuelve al agua en un sitio donde no se nota
fn recicla(i: u32) {
  let r = azar3(i);
  let g = vec3f(P.g.xyz);
  var p = vec3f(1.5 + r.x * (g.x - 3.0), 1.3 + r.y * (P.m.x - 1.6) * 0.6, 1.5 + r.z * (g.z - 3.0));
  if (P.ge.w < 0.5) {   // en la entrada de olas, la mitad por cada lado
    let a = g.x - 2.0 - r.z * 5.0; let b = g.x * 0.5 + r.x * (g.x * 0.5 - 3.0);
    if ((i & 1u) == 0u) { p.x = b; p.z = a; } else { p.x = a; p.z = b; }
  }
  p.y = max(p.y, terrH(p.x, p.z).x + 0.3);
  parts[i] = Part(vec4f(p, 0.0), vec4f(0.0, 0.0, 0.0, parts[i].vel.w), vec4f(0.0), vec4f(0.0), vec4f(0.0));
}
@compute @workgroup_size(64)
fn g2p(@builtin(global_invocation_id) gid: vec3u) {
  let i = gid.x; if (i >= P.g.w) { return; }
  let pa = parts[i];
  let dt = P.s.x;
  let g = vec3f(P.g.xyz);
  let lo = vec3f(1.05); let hi = g - vec3f(1.05);
  let techo = g.y - 2.0;
  if (pa.pos.w < -1.5) {            // en el aire por fuera de la rejilla: caída libre
    var v = pa.vel.xyz + P.ge.xyz * dt;
    var x = pa.pos.xyz + v * dt;
    if (P.ge.w > 0.5 && P.ge.w < 1.5) {
      let dentro = x.x > lo.x && x.x < hi.x && x.z > lo.z && x.z < hi.z;
      if (x.y < P.m.z) { recicla(i); return; }
      if (dentro && x.y < techo - 0.5 && x.y > P.m.y - 1.0) { parts[i] = Part(vec4f(x, 0.0), vec4f(v, pa.vel.w), vec4f(0.0, 0.0, 0.0, 1.0), vec4f(0.0), vec4f(0.0)); return; }
    } else {
      if (x.x < lo.x || x.x > hi.x) { x.x = clamp(x.x, lo.x, hi.x); v.x = 0.0; }
      if (x.z < lo.z || x.z > hi.z) { x.z = clamp(x.z, lo.z, hi.z); v.z = 0.0; }
      if (x.y < terrH(x.x, x.z).x + 0.05) { recicla(i); return; }
      if (x.y < techo - 0.5) { parts[i] = Part(vec4f(x, 0.0), vec4f(v, pa.vel.w), vec4f(0.0, 0.0, 0.0, 1.0), vec4f(0.0), vec4f(0.0)); return; }
    }
    parts[i].pos = vec4f(x, -2.0); parts[i].vel = vec4f(v, pa.vel.w);
    return;
  }
  let xp = pa.pos.xyz;
  var vN = vec3f(0.0); var vO = vec3f(0.0);
  var rows = array<vec3f, 3>(vec3f(0.0), vec3f(0.0), vec3f(0.0));
  var dn = 0.0;
  for (var c = 0u; c < 3u; c++) {
    let q = xp - compOff(c);
    let b = vec3u(floor(q));
    let f = q - vec3f(b);
    var gr = vec3f(0.0);
    for (var k = 0u; k < 8u; k++) {
      let o = vec3u(k & 1u, (k >> 1u) & 1u, k >> 2u);
      let w3 = mix(vec3f(1.0) - f, f, vec3f(o));
      let dw = vec3f(o) * 2.0 - vec3f(1.0);
      let n = nid(b.x + o.x, b.y + o.y, b.z + o.z);
      let a = grid[n][c]; let go = gridOld[n]; let w = w3.x * w3.y * w3.z;
      vN[c] += w * a; vO[c] += w * go[c]; dn += w * go.w;
      gr += vec3f(dw.x * w3.y * w3.z, w3.x * dw.y * w3.z, w3.x * w3.y * dw.z) * a;
    }
    rows[c] = gr;
  }
  var v = mix(vN, pa.vel.xyz + (vN - vO), P.s.z);
  // espuma: nace donde el agua se acelera de golpe (rompiente, choque) y dura más en la superficie que dentro
  let rho = dn / (3.0 * P.e.y);
  let aer = 1.0 - smoothstep(0.55, 0.95, rho);
  let ag = length(v - pa.vel.xyz) / (dt * P.s.y);
  let src = smoothstep(P.s.w, P.s.w * 2.5, ag) * (0.3 + 0.7 * aer);
  let rocio = 1.0 - smoothstep(0.12, 0.3, rho);
  var foam = max(max(pa.cx.w * exp(-dt / mix(P.e.w * 0.25, P.e.w, aer)), src), rocio);
  foam *= 1.0 - max(pesoEntrada(xp), esponja(xp));
  let vmag = length(v); let vmax = 2.5 / dt;
  if (vmag > vmax) { v *= vmax / vmag; }
  var x = xp + v * dt;
  // suelo y roca
  let th = terrH(x.x, x.z);
  let inv = 1.0 / sqrt(1.0 + th.y * th.y + th.z * th.z);
  let nw = vec3f(-th.y, 1.0, -th.z) * inv;
  let d = (x.y - th.x) * inv;
  if (d < 0.05) { x += nw * (0.05 - d); let vn = dot(v, nw); if (vn < 0.0) { v -= nw * vn; } }
  for (var it = 0; it < 3; it++) { let c = vec3i(floor(x)); if (c.y < 1 || c.x < 1 || c.z < 1 || c.x >= i32(P.g.x) - 1 || c.z >= i32(P.g.z) - 1 || !esSolida(c)) { break; } x += nw * 0.5; }
  // paredes; por encima del borde de la piscina, el agua se sale
  let vuela = x.y > techo || (P.ge.w > 0.5 && P.ge.w < 1.5 && x.y > P.m.y && (x.x < lo.x || x.x > hi.x || x.z < lo.z || x.z > hi.z));
  if (vuela) { parts[i] = Part(vec4f(x, -2.0), vec4f(v, pa.vel.w), vec4f(0.0, 0.0, 0.0, 1.0), vec4f(0.0), vec4f(0.0)); return; }
  if (x.x < lo.x) { x.x = lo.x; v.x = max(v.x, 0.0); }
  if (x.x > hi.x) { x.x = hi.x; v.x = min(v.x, 0.0); }
  if (x.y < lo.y) { x.y = lo.y; v.y = max(v.y, 0.0); }
  if (x.z < lo.z) { x.z = lo.z; v.z = max(v.z, 0.0); }
  if (x.z > hi.z) { x.z = hi.z; v.z = min(v.z, 0.0); }
  parts[i] = Part(vec4f(x, 0.0), vec4f(v, pa.vel.w), vec4f(rows[0], foam), vec4f(rows[1], 0.0), vec4f(rows[2], 0.0));
}

// ---- salida: superficie como campo de alturas y partículas despegadas ----
@compute @workgroup_size(8, 8)
fn superficie(@builtin(global_invocation_id) id: vec3u) {
  if (id.x >= P.g.x || id.y >= P.g.z) { return; }
  let k = id.x + P.g.x * id.y;
  let tt = terrH(f32(id.x) + 0.5, f32(id.y) + 0.5);
  let suelo = tt.x;
  campo[k] = vec4f(SECA, 0.0, 0.0, 0.0);
  atomicStore(&colF[k * 2u], 0); atomicStore(&colF[k * 2u + 1u], 0);
  if (id.x == 0u || id.y == 0u || id.x >= P.g.x - 1u || id.y >= P.g.z - 1u || suelo > f32(P.g.y) - 3.0) { return; }
  // columna de agua seguida desde el suelo
  let y0 = u32(max(floor(suelo), 0.0));
  var masa = 0.0; var alto = 0u; var visto = false;
  for (var y = y0; y < P.g.y; y++) {
    let r = grid[nid(id.x, y, id.y)].w;
    if (r < 0.15) { if (visto || y > y0 + 2u) { break; } continue; }
    visto = true; masa += r; alto = y;
  }
  if (!visto || masa < 0.12) { return; }
  // la película que resbala por una pared no es superficie (saldría un borde en dientes de sierra): se dibuja como gotas
  if (masa < 2.2 && length(tt.yz) > 0.9 && suelo > P.m.x - 1.0) { return; }
  var h = suelo + masa;
  var c = 0.0; var hay = false;
  for (var y = alto; y > y0; y--) {     // de arriba abajo, donde la densidad cruza la mitad
    let r = grid[nid(id.x, y, id.y)].w;
    if (r >= 0.5) { let r1 = grid[nid(id.x, y + 1u, id.y)].w; c = f32(y) + clamp((r - 0.5) / max(r - r1, 0.05), 0.0, 1.0); hay = true; break; }
  }
  if (hay) { h = mix(h, c, smoothstep(1.2, 2.5, masa)); }
  let ys = u32(clamp(h - 0.6, f32(y0), f32(P.g.y) - 2.0));
  let n = nid(id.x, ys, id.y);
  campo[k] = vec4f(h, 0.5 * (grid[n].x + grid[n + 1u].x), 0.5 * (grid[n].z + grid[n + P.d.x * P.d.y].z), 0.0);
}
@compute @workgroup_size(64)
fn despega(@builtin(global_invocation_id) gid: vec3u) {
  let i = gid.x; if (i >= P.g.w) { return; }
  let p = parts[i].pos; let foam = parts[i].cx.w;
  var suelta = p.w < -1.5; var rho = 0.0;
  if (!suelta) {
    let c = vec3u(floor(p.xyz));
    let k = c.x + P.g.x * c.z;
    let h = campo[k].x;
    rho = grid[nid(c.x, u32(round(p.y)), c.z)].w;
    suelta = p.y > h + 0.9;
    if (!suelta && p.y > h - 1.6) { atomicAdd(&colF[k * 2u], i32(foam * 1024.0)); atomicAdd(&colF[k * 2u + 1u], 1024); }
  }
  if (suelta) {
    let j = atomicAdd(&cab[0], 1u);
    if (j < TOPE) { lista[j * 2u] = vec4f(p.xyz, rho); lista[j * 2u + 1u] = vec4f(parts[i].vel.xyz, parts[i].vel.w + clamp(foam, 0.0, 1.0) * 0.98); }
  }
}
@compute @workgroup_size(8, 8)
fn espuma(@builtin(global_invocation_id) id: vec3u) {
  if (id.x >= P.g.x || id.y >= P.g.z) { return; }
  let k = id.x + P.g.x * id.y;
  let w = atomicLoad(&colF[k * 2u + 1u]);
  if (w > 0) { campo[k].w = f32(atomicLoad(&colF[k * 2u])) / f32(w); }
}
`;

const Fluido = {
  dev: null, PL: {}, error: null, TOPE: 24000, DT: 1 / 60, NOLA,
  // pide la GPU y compila; lanza un error si no hay WebGPU
  async init(alPerderse) {
    if (!navigator.gpu) throw new Error('sin WebGPU');
    const ad = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' });
    if (!ad) throw new Error('sin adaptador WebGPU');
    const lim = {}; for (const k of ['maxStorageBufferBindingSize', 'maxBufferSize']) lim[k] = Math.min(ad.limits[k], 1 << 30);
    const ts = ad.features.has('timestamp-query');
    const dev = this.dev = await ad.requestDevice({ requiredLimits: lim, requiredFeatures: ts ? ['timestamp-query'] : [] });
    dev.addEventListener('uncapturederror', e => { this.error = this.error || e.error.message; console.error('WebGPU: ' + e.error.message); });
    dev.lost.then(i => { if (i.reason != 'destroyed') { this.error = 'dispositivo perdido'; alPerderse(i.message); } });
    const m = dev.createShaderModule({ code: FLUIDO_WGSL }), info = await m.getCompilationInfo(), malos = info.messages.filter(x => x.type == 'error');
    if (malos.length) throw new Error(malos.map(x => `WGSL ${x.lineNum}: ${x.message}`).join('\n'));
    const K = { press_tile: { TK: 4 }, despega: { TOPE: this.TOPE } };
    await Promise.all(['sort_count', 'sort_scan', 'sort_scatter', 'p2g', 'grid_update', 'divergence', 'press_tile', 'project', 'g2p', 'superficie', 'despega', 'espuma']
      .map(async e => { this.PL[e] = await dev.createComputePipelineAsync({ layout: 'auto', compute: { module: m, entryPoint: e, constants: K[e] || {} } }); }));
    if (ts) { // cronómetro del paso (sólo para las pruebas y ?gpu)
      this.qs = dev.createQuerySet({ type: 'timestamp', count: 2 });
      this.qb = dev.createBuffer({ size: 16, usage: GPUBufferUsage.QUERY_RESOLVE | GPUBufferUsage.COPY_SRC });
    }
  },
  // c: { esc, gx, gy, gz, nivel, borde, suelo, celda, sol: Uint32Array(nodos), terr: Float32Array((gx+1)(gz+1)), part: Float32Array(n·20), entrada: [z0, z1, ritmo, prof], bajio: [z0, z1], topeOla, esponja: [ancho, ritmo], pres, gEsp: aceleración (g) donde nace la espuma, tEsp: su vida (s) }
  crear(c) {
    const dev = this.dev, n = c.part.length / 20, D = [c.gx + 1, c.gy + 1, c.gz + 1], N3 = D[0] * D[1] * D[2], U = GPUBufferUsage, bufs = [];
    const mk = (size, usage = U.STORAGE | U.COPY_DST | U.COPY_SRC) => { const b = dev.createBuffer({ size: Math.max(16, Math.ceil(size / 4) * 4), usage }); bufs.push(b); return b; };
    const nc = c.gx * c.gz, tam = { cab: 16, campo: nc * 16, lista: this.TOPE * 32 };
    const WA = 40, WB = WA + 4 * NOLA, IM = WB + 4 * NOLA, FR = IM + 64, NPAR = FR + 48;   // dónde empieza cada tabla de Par, en floats
    const B = { par: mk(4 * NPAR, U.UNIFORM | U.COPY_DST), A: mk(n * 80), B: mk(n * 80), acc: mk(N3 * 24), marker: mk(N3 * 4), grid: mk(N3 * 16), old: mk(N3 * 16), ctype: mk(N3 * 4), sol: mk(N3 * 4), pr: mk(N3 * 4), coef: mk(N3 * 8),
      terr: mk(c.terr.byteLength), cnt: mk(N3 * 4), start: mk(N3 * 4), rank: mk(n * 4), campo: mk(tam.campo), colF: mk(nc * 8), cab: mk(16), lista: mk(tam.lista) };
    dev.queue.writeBuffer(B.A, 0, c.part); dev.queue.writeBuffer(B.sol, 0, c.sol); dev.queue.writeBuffer(B.terr, 0, c.terr);
    const bg = (e, m) => dev.createBindGroup({ layout: this.PL[e].getBindGroupLayout(0), entries: Object.entries(m).map(([b, buffer]) => ({ binding: +b, resource: { buffer } })) });
    const lado = [[B.A, B.B], [B.B, B.A]].map(([a, b]) => ({
      sort_count: bg('sort_count', { 0: B.par, 1: a, 16: B.cnt, 18: B.rank }), sort_scatter: bg('sort_scatter', { 0: B.par, 1: a, 15: b, 17: B.start, 18: B.rank }),
      p2g: bg('p2g', { 0: B.par, 1: a, 2: B.acc, 3: B.marker }), g2p: bg('g2p', { 0: B.par, 1: a, 4: B.grid, 5: B.old, 7: B.sol, 9: B.terr }),
      despega: bg('despega', { 0: B.par, 1: a, 4: B.grid, 20: B.campo, 21: B.colF, 22: B.cab, 23: B.lista }) }));
    const com = { sort_scan: bg('sort_scan', { 0: B.par, 16: B.cnt, 17: B.start }), grid_update: bg('grid_update', { 0: B.par, 2: B.acc, 3: B.marker, 4: B.grid, 5: B.old, 6: B.ctype, 7: B.sol }),
      divergence: bg('divergence', { 0: B.par, 4: B.grid, 5: B.old, 6: B.ctype, 8: B.pr, 11: B.coef }), press_tile: bg('press_tile', { 0: B.par, 8: B.pr, 11: B.coef }),
      project: bg('project', { 0: B.par, 4: B.grid, 6: B.ctype, 8: B.pr }), superficie: bg('superficie', { 0: B.par, 4: B.grid, 9: B.terr, 20: B.campo, 21: B.colF }), espuma: bg('espuma', { 0: B.par, 20: B.campo, 21: B.colF }) };
    const total = tam.cab + tam.campo + tam.lista + 16;
    const anillo = Array.from({ length: 4 }, () => ({ b: mk(total, U.COPY_DST | U.MAP_READ), libre: true }));
    const pd = new ArrayBuffer(4 * NPAR), F = new Float32Array(pd), I = new Uint32Array(pd), PL = this.PL, TOPE = this.TOPE, DT = this.DT, self = this;
    I.set([c.gx, c.gy, c.gz, n, ...D, N3], 0);
    const G = 9.81 / c.celda;
    F.set([DT, G, 0.95, c.gEsp || 1.6, 3, 8, c.topeOla || 1e6, c.tEsp || 4], 8); F.set([0, -G, 0, c.esc], 16); F.set([c.nivel, c.borde, c.suelo, c.celda], 20);
    F.set(c.entrada || [1e6, 1e6 + 1, 0, 8], 24); F.set(c.esponja || [0, 0], 28); F.set(c.bajio || [-2, -1], 34);
    let pasos = 0, cur = 0, vivo = true;
    const sim = {
      n, c, F, ms: 0,
      get pasos() { return pasos; }, get tiempo() { return pasos * DT; },
      // ¿hay hueco para otra lectura? Si no, la GPU va retrasada y es mejor no encolar más
      get libre() { return anillo.some(a => a.libre); },
      // un paso; o = { g: [x,y,z] en celdas/s², olas: [[kx,kz,A,fase,ω/senh(kH),k,dx,dz]…], retorno: [x, z, lado +x, lado +z], impulsos: [[x,y,z,r,vx,vy,vz]…], frentes: [[…10]…] }
      paso(o) {
        F.set(o.g || [0, -G, 0], 16);
        (o.olas || []).forEach((w, i) => { F.set(w.slice(0, 4), WA + i * 4); F.set(w.slice(4, 8), WB + i * 4); });
        const im = (o.impulsos || []).slice(0, 8), fr = (o.frentes || []).slice(0, 4);
        im.forEach((v, i) => { F.set(v.slice(0, 4), IM + i * 8); F.set([v[4], v[5], v[6], 0], IM + 4 + i * 8); });
        fr.forEach((v, i) => { F.set(v, FR + i * 12); });
        F[30] = im.length; F[31] = fr.length; F[32] = pasos * DT; F[33] = 1 + (pasos % 4096); F.set(o.retorno || [0, 0, 0, 0], 36);
        dev.queue.writeBuffer(B.par, 0, pd);
        const enc = dev.createCommandEncoder(), dp = Math.ceil(n / 64), dg = [Math.ceil(D[0] / 8), Math.ceil(D[1] / 4), Math.ceil(D[2] / 2)];
        const ordena = pasos % 24 == 0;
        if (ordena) enc.clearBuffer(B.cnt);
        const p = enc.beginComputePass(self.qs ? { timestampWrites: { querySet: self.qs, beginningOfPassWriteIndex: 0, endOfPassWriteIndex: 1 } } : {});
        const run = (e, g, ...w) => { p.setPipeline(PL[e]); p.setBindGroup(0, g[e]); p.dispatchWorkgroups(...w); };
        if (ordena) { run('sort_count', lado[cur], dp); run('sort_scan', com, 1); run('sort_scatter', lado[cur], dp); cur ^= 1; }
        run('p2g', lado[cur], dp); run('grid_update', com, ...dg); run('divergence', com, ...dg);
        p.setPipeline(PL.press_tile); p.setBindGroup(0, com.press_tile);
        for (let i = 0; i < (c.pres || 8); i++) p.dispatchWorkgroups(Math.ceil(D[0] / 8), Math.ceil(D[1] / 8), Math.ceil(D[2] / 4));
        run('project', com, ...dg); run('g2p', lado[cur], dp);
        p.end(); dev.queue.submit([enc.finish()]); pasos++;
      },
      // extrae la superficie y la manda a la CPU sin esperar; cb(campo, lista, cuántas, tiempo)
      lee(cb) {
        const a = anillo.find(x => x.libre); if (!a) return;
        const enc = dev.createCommandEncoder(), t = pasos * DT; enc.clearBuffer(B.cab);
        const p = enc.beginComputePass(), w2 = [Math.ceil(c.gx / 8), Math.ceil(c.gz / 8)];
        const run = (e, g, ...w) => { p.setPipeline(PL[e]); p.setBindGroup(0, g[e]); p.dispatchWorkgroups(...w); };
        run('superficie', com, ...w2); run('despega', lado[cur], Math.ceil(n / 64)); run('espuma', com, ...w2); p.end();
        enc.copyBufferToBuffer(B.cab, 0, a.b, 0, 16); enc.copyBufferToBuffer(B.campo, 0, a.b, 16, tam.campo); enc.copyBufferToBuffer(B.lista, 0, a.b, 16 + tam.campo, tam.lista);
        if (self.qs) { enc.resolveQuerySet(self.qs, 0, 2, self.qb, 0); enc.copyBufferToBuffer(self.qb, 0, a.b, 16 + tam.campo + tam.lista, 16); }
        dev.queue.submit([enc.finish()]); a.libre = false;
        a.b.mapAsync(GPUMapMode.READ).then(() => {
          if (!vivo) return;
          const r = a.b.getMappedRange(), m = Math.min(new Uint32Array(r, 0, 1)[0], TOPE);
          if (self.qs) { const q = new BigUint64Array(r.slice(16 + tam.campo + tam.lista)), v = Number(q[1] - q[0]) / 1e6; if (v >= 0 && v < 200) sim.ms = sim.ms ? sim.ms * 0.95 + v * 0.05 : v; }
          cb(new Float32Array(r, 16, nc * 4), new Float32Array(r, 16 + tam.campo, m * 8), m, t);
          a.b.unmap(); a.libre = true;
        }, () => {});
      },
      destruye() { vivo = false; bufs.forEach(b => b.destroy()); },
    };
    dev.queue.writeBuffer(B.par, 0, pd);
    return sim;
  },
};
