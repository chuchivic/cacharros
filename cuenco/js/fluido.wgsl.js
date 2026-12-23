// Fluido FLIP en rejilla. Viene de oleaje-realista (P2G en punto fijo, presión por teselas, corrección de volumen) con otra frontera:
// aquí el sólido es una mano que se mueve, la rejilla la sigue y sus seis caras están abiertas.
// Unidades: celdas y segundos, en ejes del mundo (y hacia arriba). Las velocidades son absolutas aunque la rejilla se mueva.
export const FLUIDO = /* wgsl */`
struct Part { pos: vec4f, vel: vec4f, cx: vec4f, cy: vec4f, cz: vec4f };   // pos.w: −1 muerta, 0 fluido, 1 chorro en caída libre (entonces cx.w, cy.w = distancia inicial al eje y cz.w = velocidad inicial)
struct Params { g: vec4u, d: vec4u, s: vec4f, e: vec4f, f: vec4f };        // g=(celdas xyz, nº de partículas) d=(nodos xyz, total) s=(dt, k de volumen, mezcla FLIP, v máx) e=(partículas por celda, adherencia, roce de la película, roce del agua) f=(cohesión, radio de unión entre dedos, distancia a la mano que cuenta como retenida, 0)
struct Cap { a: vec4f, b: vec4f, va: vec4f, vb: vec4f };                   // extremos y radios; velocidades; va.w = grupo (0 palma, 1..5 dedos)
struct Paso { ge: vec4f, sh: vec4f, em: vec4u, s0: vec4f, s1: vec4f, kb: vec4f, li: array<vec4f, 2>, caps: array<Cap, 96> };
// Part.vel.w = tamaño con que se dibuja (la película y las gotas sueltas, más finas)
// ge=(gravedad, tiempo) sh=(desplazamiento de la rejilla, 0) em=(cuántas nacen, semilla, tipo, nº de manos) s0=(origen, radio) s1=(velocidad, largo) kb=(y mínima, y máxima, |x,z| máximo, y desde la que cuenta como retenida) li=libre
@group(0) @binding(0) var<uniform> P: Params;
@group(0) @binding(1) var<storage, read_write> parts: array<Part>;
@group(0) @binding(2) var<storage, read_write> acc: array<atomic<i32>>;    // 6 por nodo: (momento, peso) × (u, v, w)
@group(0) @binding(3) var<storage, read_write> marker: array<atomic<u32>>;
@group(0) @binding(4) var<storage, read_write> grid: array<vec4f>;
@group(0) @binding(5) var<storage, read_write> gridOld: array<vec4f>;      // velocidad tras el P2G, ANTES de la gravedad; .w = densidad
@group(0) @binding(6) var<storage, read_write> ctype: array<u32>;          // 0 aire, 1 fluido, 2 mano
@group(0) @binding(8) var<storage, read_write> pr: array<f32>;
@group(0) @binding(11) var<storage, read_write> coef: array<vec2f>;
@group(0) @binding(13) var<storage, read_write> ind: array<atomic<u32>>;   // [0..3] dibujo indirecto, [4] nacidas, [5] vivas, [6] en la mano, [8..17] partículas que rozan cada yema
@group(0) @binding(14) var<storage, read_write> surf: array<u32>;
@group(0) @binding(19) var<storage, read_write> sol: array<vec4f>;         // mano: velocidad y distancia con signo en el centro de cada celda
@group(0) @binding(20) var<uniform> S: Paso;
// teselas de 8×8×4 celdas con agua: [cuántas, 1, 1, 0, índices…, marcas…]. La presión solo se calcula en ellas
@group(0) @binding(21) var<storage, read_write> tes: array<atomic<u32>>;
@group(0) @binding(22) var<storage, read> tesL: array<u32>;
@group(0) @binding(23) var<storage, read_write> cri: array<vec4u>;         // por tesela: qué cápsulas de cada mano quedan cerca, y distancia mínima si ninguna
override TK: u32 = 4u;
override COL: u32 = 0u;
const FP: f32 = 16384.0;

fn nid(x: u32, y: u32, z: u32) -> u32 { return x + P.d.x * (y + P.d.y * z); }
fn nTes() -> vec3u { return vec3u(P.d.x / 8u, P.d.y / 8u, P.d.z / 4u); }
fn compOff(c: u32) -> vec3f { if (c == 0u) { return vec3f(0.0, 0.5, 0.5); } if (c == 1u) { return vec3f(0.5, 0.0, 0.5); } return vec3f(0.5, 0.5, 0.0); }
fn dentro(x: vec3f) -> bool { return all(x >= vec3f(1.0)) && all(x < vec3f(P.g.xyz) - vec3f(1.0)); }
fn pcg(v: u32) -> u32 { let s = v * 747796405u + 2891336453u; let w = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u; return (w >> 22u) ^ w; }
fn azar(s: ptr<function, u32>) -> f32 { *s = pcg(*s); return f32(*s) / 4294967296.0; }

// ---- P2G ----
@compute @workgroup_size(64)
fn p2g(@builtin(global_invocation_id) gid: vec3u) {
  let i = gid.x;
  if (i >= P.g.w) { return; }
  let pa = parts[i];
  if (pa.pos.w < -0.5 || !dentro(pa.pos.xyz)) { return; }
  let xp = pa.pos.xyz;
  let cell = vec3u(xp);
  atomicAdd(&marker[nid(cell.x, cell.y, cell.z)], 1u);
  let R = mat3x3f(pa.cx.xyz, pa.cy.xyz, pa.cz.xyz);
  for (var c = 0u; c < 3u; c++) {
    let off = compOff(c);
    let q = xp - off;
    let b = vec3u(floor(q));
    let f = q - vec3f(b);
    let row = R[c];
    let vc = pa.vel[c];
    for (var k = 0u; k < 8u; k++) {
      let o = vec3u(k & 1u, (k >> 1u) & 1u, k >> 2u);
      let wv = select(1.0 - f, f, o == vec3u(1u));
      let w = wv.x * wv.y * wv.z;
      let np = b + o;
      let val = vc + dot(row, vec3f(np) + off - xp);
      let base = nid(np.x, np.y, np.z) * 6u + c * 2u;
      atomicAdd(&acc[base], i32(round(val * w * FP)));
      atomicAdd(&acc[base + 1u], i32(round(w * FP)));
    }
  }
}

// ---- la mano: distancia con signo y velocidad en cada celda ----
struct SV { v: vec3f, d: f32 };
fn une(a: SV, b: SV, k: f32) -> SV {      // unión suave: cierra los huecos menores de k/2 entre dedos vecinos, como hace la carne
  let h = clamp(0.5 + 0.5 * (b.d - a.d) / k, 0.0, 1.0);
  return SV(mix(b.v, a.v, h), mix(b.d, a.d, h) - k * h * (1.0 - h));
}
fn mano(p: vec3f, m: u32, lo: u32, hi: u32) -> SV {
  var g: array<SV, 6>;
  for (var j = 0u; j < 6u; j++) { g[j] = SV(vec3f(0.0), 1000.0); }
  var b = lo;
  var base = m * 48u;
  var otra = hi;
  loop {
    if (b == 0u) { if (otra == 0u) { break; } b = otra; otra = 0u; base += 32u; }
    let c = S.caps[base + firstTrailingBit(b)];
    b &= b - 1u;
    let ba = c.b.xyz - c.a.xyz;
    let pa = p - c.a.xyz;
    let t = clamp(dot(pa, ba) / max(dot(ba, ba), 0.0001), 0.0, 1.0);
    let q = pa - ba * t;
    let d = sqrt(dot(q, q)) - mix(c.a.w, c.b.w, t);
    let k = u32(c.va.w);
    if (d < g[k].d) { g[k] = SV(mix(c.va.xyz, c.vb.xyz, t), d); }
  }
  var r = g[0];
  for (var j = 1u; j < 6u; j++) { if (g[j].d < r.d) { r = g[j]; } }
  for (var j = 1u; j < 5u; j++) { let u = une(g[j], g[j + 1u], P.f.y); if (u.d < r.d) { r = u; } }
  return r;
}
@compute @workgroup_size(64)
fn criba(@builtin(global_invocation_id) id: vec3u) {
  let nt = nTes();
  if (id.x >= nt.x * nt.y * nt.z) { return; }
  let p = vec3f(vec3u(id.x % nt.x, (id.x / nt.x) % nt.y, id.x / (nt.x * nt.y)) * vec3u(8u, 8u, 4u)) + vec3f(4.0, 4.0, 2.0);
  var r = vec4u(0u);
  var dm = 1000.0;
  for (var j = 0u; j < S.em.w * 48u; j++) {
    let c = S.caps[j];
    let ba = c.b.xyz - c.a.xyz;
    let pa = p - c.a.xyz;
    let t = clamp(dot(pa, ba) / max(dot(ba, ba), 0.0001), 0.0, 1.0);
    let d = length(pa - ba * t) - mix(c.a.w, c.b.w, t) - 5.7;      // 5,7: del centro a la celda más lejana de la tesela
    dm = min(dm, d);
    if (d < 3.0 + P.f.y) { let m = j / 48u; let k = j - m * 48u; if (k < 32u) { r[m] |= 1u << k; } else { r.w |= 1u << (k - 32u + 16u * m); } }
  }
  r.z = bitcast<u32>(max(dm, 0.0));
  cri[id.x] = r;
}
@compute @workgroup_size(8, 4, 2)
fn solidos(@builtin(global_invocation_id) id: vec3u) {
  if (any(id >= P.d.xyz)) { return; }
  let n = nid(id.x, id.y, id.z);
  let nt = nTes();
  let ntt = nt.x * nt.y * nt.z;
  if (n == 0u) { atomicStore(&tes[0], 0u); atomicStore(&tes[1], 1u); atomicStore(&tes[2], 1u); }
  if (n < ntt) { atomicStore(&tes[4u + ntt + n], 0u); }
  let p = vec3f(id) + vec3f(0.5);
  var r = SV(vec3f(0.0), 1000.0);
  let cr = cri[min(id.x / 8u, nt.x - 1u) + nt.x * (min(id.y / 8u, nt.y - 1u) + nt.y * min(id.z / 4u, nt.z - 1u))];
  let hx = cr.w & 0xffffu;
  let hy = cr.w >> 16u;
  if ((cr.x | cr.y | cr.w) == 0u) { r.d = bitcast<f32>(cr.z); }
  else {
    if ((cr.x | hx) != 0u) { r = mano(p, 0u, cr.x, hx); }
    if ((cr.y | hy) != 0u) { let q = mano(p, 1u, cr.y, hy); if ((cr.x | hx) != 0u) { r = une(r, q, P.f.y); } else { r = q; } }      // dos manos juntas también se sellan
  }
  sol[n] = vec4f(r.v, r.d);
  // celda de mano: el centro está dentro. En la franja del borde manda si hay agua: una partícula legal nunca queda en una celda sólida
  let mk = atomicExchange(&marker[n], 0u);
  var t = 0u;
  if (all(id > vec3u(0u)) && all(id < P.g.xyz - vec3u(1u))) {
    if (r.d < -0.62) { t = 2u; } else if (mk > 0u) { t = 1u; } else if (r.d < 0.0) { t = 2u; }
  }
  ctype[n] = t;
}

@compute @workgroup_size(8, 4, 2)
fn grid_update(@builtin(global_invocation_id) id: vec3u) {
  if (any(id >= P.d.xyz)) { return; }
  let n = nid(id.x, id.y, id.z);
  var v = vec3f(0.0);
  var v0 = vec3f(0.0);
  var dens = 0.0;
  for (var c = 0u; c < 3u; c++) {
    let m = atomicExchange(&acc[n * 6u + c * 2u], 0);
    let w = atomicExchange(&acc[n * 6u + c * 2u + 1u], 0);
    dens += f32(w) / (3.0 * FP);
    if (w > 0) { v0[c] = f32(m) / f32(w); v[c] = v0[c] + S.ge[c] * P.s.x; }
  }
  // caras que tocan la mano: llevan la velocidad de la mano (en v y en v0, para que el FLIP no vea un rozamiento falso)
  let tH = ctype[n];
  var st = vec3u(1u, P.d.x, P.d.x * P.d.y);
  for (var c = 0u; c < 3u; c++) {
    if (id[c] == 0u) { continue; }
    let m = n - st[c];
    let a = tH == 2u;
    let b = ctype[m] == 2u;
    if (a || b) { var s = sol[n][c]; if (!a) { s = sol[m][c]; } else if (b) { s = 0.5 * (s + sol[m][c]); } v[c] = s; v0[c] = s; }
  }
  grid[n] = vec4f(v, 0.0);
  gridOld[n] = vec4f(v0, dens);
}

@compute @workgroup_size(8, 4, 2)
fn divergence(@builtin(global_invocation_id) id: vec3u) {
  if (any(id >= P.g.xyz)) { return; }
  let n = nid(id.x, id.y, id.z);
  if (ctype[n] != 1u) { coef[n] = vec2f(0.0); pr[n] = 0.0; return; }
  let sy = P.d.x;
  let sz = P.d.x * P.d.y;
  var d = grid[n + 1u].x - grid[n].x + grid[n + sy].y - grid[n].y + grid[n + sz].z - grid[n].z;
  var rho = 0.0;
  for (var k = 0u; k < 8u; k++) { rho += gridOld[n + (k & 1u) + ((k >> 1u) & 1u) * sy + (k >> 2u) * sz].w; }
  d -= P.s.y * clamp(rho / (8.0 * P.e.x) - 1.0, 0.0, 0.5);
  let cnt = f32(ctype[n - 1u] != 2u) + f32(ctype[n + 1u] != 2u) + f32(ctype[n - sy] != 2u) + f32(ctype[n + sy] != 2u) + f32(ctype[n - sz] != 2u) + f32(ctype[n + sz] != 2u);
  let ic = select(0.0, 1.0 / cnt, cnt > 0.0);
  coef[n] = vec2f(ic, d / P.s.x * ic);
  let nt = nTes();
  let ntt = nt.x * nt.y * nt.z;
  let t = id.x / 8u + nt.x * (id.y / 8u + nt.y * (id.z / 4u));
  if (atomicLoad(&tes[4u + ntt + t]) == 0u && atomicExchange(&tes[4u + ntt + t], 1u) == 0u) { atomicStore(&tes[4u + atomicAdd(&tes[0], 1u)], t); }
}
fn tesela(k: u32) -> vec3u { let nt = nTes(); let t = tesL[4u + k]; return vec3u(t % nt.x, (t / nt.x) % nt.y, t / (nt.x * nt.y)); }

// presión por teselas 8×8×4 con halo de 1: TK iteraciones rojo-negro en memoria compartida por cada tanda
var<workgroup> sp: array<f32, 600>;
var<workgroup> sc: array<vec2f, 600>;
@compute @workgroup_size(8, 8, 4)
fn press_tile(@builtin(workgroup_id) wg: vec3u, @builtin(local_invocation_id) li: vec3u, @builtin(local_invocation_index) lidx: u32) {
  let o = vec3i(tesela(wg.x) * vec3u(8u, 8u, 4u)) - vec3i(1);
  let D = vec3i(P.d.xyz);
  for (var e = lidx; e < 600u; e += 256u) {
    let g = o + vec3i(i32(e % 10u), i32((e / 10u) % 10u), i32(e / 100u));
    var p = 0.0;
    var c = vec2f(0.0);
    if (all(g >= vec3i(0)) && all(g < D)) { let n = nid(u32(g.x), u32(g.y), u32(g.z)); p = pr[n]; c = coef[n]; }
    sp[e] = p;
    sc[e] = c;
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

// lo mismo sin memoria compartida ni barreras, un color por pasada: más rápido en CPU (pruebas sin GPU)
@compute @workgroup_size(8, 8, 4)
fn press_color(@builtin(workgroup_id) wg: vec3u, @builtin(local_invocation_id) li: vec3u) {
  let g = tesela(wg.x) * vec3u(8u, 8u, 4u) + li;
  if (((g.x + g.y + g.z) & 1u) != COL) { return; }
  let n = nid(g.x, g.y, g.z);
  let c = coef[n];
  if (c.x == 0.0) { return; }
  let sy = P.d.x;
  let sz = P.d.x * P.d.y;
  pr[n] = (pr[n - 1u] + pr[n + 1u] + pr[n - sy] + pr[n + sy] + pr[n - sz] + pr[n + sz]) * c.x - c.y;
}

fn pv(n: u32) -> f32 { return select(0.0, pr[n], ctype[n] == 1u); }
@compute @workgroup_size(8, 4, 2)
fn project(@builtin(global_invocation_id) id: vec3u) {
  if (any(id >= P.d.xyz)) { return; }
  let n = nid(id.x, id.y, id.z);
  let t = ctype[n];
  if (t == 2u) { return; }
  let st = vec3u(1u, P.d.x, P.d.x * P.d.y);
  var v = grid[n].xyz;
  for (var c = 0u; c < 3u; c++) {
    if (id[c] == 0u) { continue; }
    let ta = ctype[n - st[c]];
    if (ta != 2u && (ta == 1u || t == 1u)) { v[c] -= P.s.x * (pv(n) - pv(n - st[c])); }
  }
  grid[n] = vec4f(v, 0.0);
}

// distancia, normal y velocidad de la mano en un punto (trilineal sobre centros de celda)
struct Piel { v: vec3f, d: f32, n: vec3f };
fn piel(x: vec3f) -> Piel {
  let q = clamp(x - vec3f(0.5), vec3f(0.0), vec3f(P.d.xyz) - vec3f(1.01));
  let b = vec3u(q);
  let f = q - vec3f(b);
  var r = vec4f(0.0);
  var g = vec3f(0.0);
  for (var k = 0u; k < 8u; k++) {
    let o = vec3u(k & 1u, (k >> 1u) & 1u, k >> 2u);
    let up = o == vec3u(1u);
    let w = select(1.0 - f, f, up);
    let s = select(vec3f(-1.0), vec3f(1.0), up);
    let a = sol[nid(b.x + o.x, b.y + o.y, b.z + o.z)];
    r += a * (w.x * w.y * w.z);
    g += a.w * s * vec3f(w.y * w.z, w.x * w.z, w.x * w.y);
  }
  let l = length(g);
  return Piel(r.xyz, r.w, select(vec3f(0.0, 1.0, 0.0), g / l, l > 0.0001));
}

var<workgroup> wsurf: atomic<u32>;
var<workgroup> wviva: atomic<u32>;
var<workgroup> wmano: atomic<u32>;
var<workgroup> wbase: u32;
@compute @workgroup_size(64)
fn g2p(@builtin(global_invocation_id) gid: vec3u, @builtin(local_invocation_index) li: u32) {
  let i = gid.x;
  let dt = P.s.x;
  var isSurf = false;
  if (i < P.g.w) {
    var pa = parts[i];
    if (pa.pos.w < -0.5) {
      // muerta: puede renacer en el chorro
      if (S.em.x > 0u && atomicLoad(&ind[4]) < S.em.x) {
        let e = atomicAdd(&ind[4], 1u);
        if (e < S.em.x) {
          var s = pcg(i ^ pcg(S.em.y));
          var o = vec3f(0.0);
          if (S.em.z == 3u) {        // gota gigante: esfera
            let z = azar(&s) * 2.0 - 1.0; let a = azar(&s) * 6.2831853; let r = pow(azar(&s), 0.33333); let h = sqrt(1.0 - z * z);
            o = vec3f(h * cos(a), z, h * sin(a)) * r * S.s0.w;
            pa = Part(vec4f(S.s0.xyz + o, 0.0), vec4f(S.s1.xyz, 1.0), vec4f(0.0), vec4f(0.0), vec4f(0.0));
          } else if (S.em.z == 2u) {   // lluvia: gotas de cinco partículas repartidas por un disco
            var q = pcg(e / 5u + pcg(S.em.y * 31u)); let a = azar(&q) * 6.2831853; let r = sqrt(azar(&q)) * S.s0.w; let y = azar(&q) * 9.0;
            o = vec3f(r * cos(a) + azar(&s) * 0.5, y + azar(&s) * 0.9, r * sin(a) + azar(&s) * 0.5);
            pa = Part(vec4f(S.s0.xyz + o, 1.0), vec4f(S.s1.xyz, 0.75), vec4f(0.0), vec4f(0.0), vec4f(0.0, 0.0, 0.0, 1.0));
          } else if (S.em.z == 1u) {   // jarra: una lengua ancha que sale con empuje y desordenada
            let a = azar(&s) * 6.2831853; let r = sqrt(azar(&s)) * S.s0.w; let l = normalize(vec3f(-S.s1.z, 0.0, S.s1.x) + vec3f(0.0001, 0.0, 0.0)); let ta = dt * azar(&s);
            o = l * (r * cos(a) * 1.9) + vec3f(0.0, r * sin(a) * 0.55, 0.0);
            pa = Part(vec4f(S.s0.xyz + o + S.s1.xyz * ta, 0.0), vec4f(S.s1.xyz + S.ge.xyz * ta + l * (cos(a) * r * 1.5), 1.0), vec4f(0.0), vec4f(0.0), vec4f(0.0));
          } else {                    // grifo: disco que avanza
            let a = azar(&s) * 6.2831853; let r = sqrt(azar(&s)) * S.s0.w;
            o = vec3f(r * cos(a), 0.0, r * sin(a));
            let ta = dt * azar(&s);      // cada una nació en un instante distinto del paso: si no, el chorro sale a cuentas
            pa = Part(vec4f(S.s0.xyz + o + S.s1.xyz * ta + S.ge.xyz * ta * ta * 0.5, 1.0), vec4f(S.s1.xyz + S.ge.xyz * ta, 1.0), vec4f(0.0, 0.0, 0.0, o.x), vec4f(0.0, 0.0, 0.0, o.z), vec4f(0.0, 0.0, 0.0, max(-S.s1.y, 1.0)));
          }
          parts[i] = pa;
        }
      }
    } else {
      let xp = pa.pos.xyz;
      var modo = pa.pos.w;
      var tam = pa.vel.w;
      var v = pa.vel.xyz + S.ge.xyz * dt;
      if (modo > 0.5) {      // el chorro se estrecha al acelerar, como el de un grifo: radio ∝ (v0/v)^½
        let u = max(-v.y, 1.0); let k = -0.5 * sqrt(pa.cz.w / u) / u * abs(S.ge.y);
        v = vec3f(pa.cx.w * k, v.y, pa.cy.w * k);
      }
      var C = array<vec3f, 3>(vec3f(0.0), vec3f(0.0), vec3f(0.0));
      var x = xp + v * dt;
      if (dentro(xp)) {
        var vN = vec3f(0.0);
        var vO = vec3f(0.0);
        var dn = 0.0;
        var gd = vec3f(0.0);
        for (var c = 0u; c < 3u; c++) {
          let q = xp - compOff(c);
          let b = vec3u(floor(q));
          let f = q - vec3f(b);
          for (var k = 0u; k < 8u; k++) {
            let o = vec3u(k & 1u, (k >> 1u) & 1u, k >> 2u);
            let up = o == vec3u(1u);
            let w = select(1.0 - f, f, up);
            let s = select(vec3f(-1.0), vec3f(1.0), up);
            let n = nid(b.x + o.x, b.y + o.y, b.z + o.z);
            let dw = s * vec3f(w.y * w.z, w.x * w.z, w.x * w.y);
            let ww = w.x * w.y * w.z;
            let a = grid[n][c];
            let go = gridOld[n];
            vN[c] += ww * a;
            vO[c] += ww * go[c];
            dn += ww * go.w;
            gd += dw * go.w;
            C[c] += dw * a;
          }
        }
        let rho = dn / (3.0 * P.e.x);
        gd /= 3.0 * P.e.x;
        let sk = piel(xp);
        var libre = false;
        if (modo > 0.5) {
          libre = sk.d > 1.5 && length(vN - v) < 0.22 * length(v) + 8.0;
          if (!libre) { modo = 0.0; }
        }
        if (!libre) { tam += (0.5 + 0.5 * smoothstep(0.06, 0.55, rho) - tam) * 0.12; }
        if (libre) { C[0] = vec3f(0.0); C[1] = vec3f(0.0); C[2] = vec3f(0.0); }
        else {
          v = mix(vN, pa.vel.xyz + (vN - vO), P.s.z);
          // cohesión: las hebras y gotas sueltas se recogen hacia donde hay más agua
          let fina = 1.0 - smoothstep(0.35, 0.95, rho);
          let lg = length(gd);
          if (lg > 0.02) { v += gd / lg * min(lg * 4.0, 1.0) * fina * P.f.x * dt; }
          // la piel moja: una película fina se pega y resbala despacio; con más agua, gana el peso y gotea
          if (sk.d < 1.6) {
            for (var j = 0u; j < S.em.w * 5u; j++) { let y = S.caps[(j / 5u) * 48u + (j % 5u) * 3u + 2u].b; if (distance(xp, y.xyz) < y.w + 1.5) { atomicAdd(&ind[8u + j], 1u); } }
            let cerca = 1.0 - smoothstep(0.6, 1.6, sk.d);
            let peli = (1.0 - smoothstep(0.10, 0.42, rho)) * cerca;
            let rel = v - sk.v;
            let vn = dot(rel, sk.n);
            let vt = rel - sk.n * vn;
            v = sk.v + sk.n * (vn - peli * P.e.y * dt) + vt * exp(-dt * (cerca * P.e.w + peli * P.e.z));
          }
          let vm = length(v);
          if (vm > P.s.w) { v *= P.s.w / vm; }
          // colisión continua en el sistema de la mano: se sigue el recorrido desde donde estaría la partícula si fuese pegada a ella
          x = xp + v * dt;
          if (sk.d < 2.0 + length(v - sk.v) * dt) {
            let p0 = xp + sk.v * dt;
            for (var k = 1; k <= 4; k++) {
              let q = mix(p0, x, f32(k) * 0.25);
              let s = piel(q);
              if (s.d < 0.05) {
                let vn = dot(v - s.v, s.n);
                if (vn < 0.0) { v -= s.n * vn; }
                var resto = x - q;
                resto -= s.n * min(dot(resto, s.n), 0.0);
                x = q + s.n * min(0.05 - s.d, 1.0) + resto;
                let s2 = piel(x);
                if (s2.d < 0.05) { x += s2.n * min(0.05 - s2.d, 1.0); let v2 = dot(v - s2.v, s2.n); if (v2 < 0.0) { v -= s2.n * v2; } }
                break;
              }
            }
          }
          let cc = vec3u(xp);
          isSurf = rho < 0.6 || ctype[nid(cc.x - 1u, cc.y, cc.z)] != 1u || ctype[nid(cc.x + 1u, cc.y, cc.z)] != 1u || ctype[nid(cc.x, cc.y - 1u, cc.z)] != 1u
                || ctype[nid(cc.x, cc.y + 1u, cc.z)] != 1u || ctype[nid(cc.x, cc.y, cc.z - 1u)] != 1u || ctype[nid(cc.x, cc.y, cc.z + 1u)] != 1u;
        }
        if (modo > 0.5) { isSurf = true; }
        atomicAdd(&wviva, 1u);
        if (modo < 0.5 && sk.d < P.f.z && xp.y > S.kb.w) { atomicAdd(&wmano, 1u); }
      } else { isSurf = true; }
      x -= S.sh.xyz;       // la rejilla se ha movido: misma posición en el mundo, otra en la rejilla
      let me = vec3f(P.g.xyz) * 0.5;
      if (x.y < S.kb.x || x.y > S.kb.y || abs(x.x - me.x) > S.kb.z || abs(x.z - me.z) > S.kb.z || !(dot(x, x) < 1e12)) { modo = -1.0; isSurf = false; x = vec3f(0.0); }
      parts[i] = Part(vec4f(x, modo), vec4f(v, tam), vec4f(C[0], pa.cx.w), vec4f(C[1], pa.cy.w), vec4f(C[2], pa.cz.w));
    }
  }
  var mine = 0u;
  if (isSurf) { mine = atomicAdd(&wsurf, 1u); }
  workgroupBarrier();
  if (li == 0u) { wbase = atomicAdd(&ind[1], atomicLoad(&wsurf)); atomicAdd(&ind[5], atomicLoad(&wviva)); atomicAdd(&ind[6], atomicLoad(&wmano)); }
  workgroupBarrier();
  if (isSurf) { surf[wbase + mine] = i; }
}
`;
