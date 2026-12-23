// Dibujo en espacio de pantalla, a partir del de oleaje-realista: profundidad de las partículas → filtro bilateral → superficie.
// Lo nuevo: el agua refracta el vídeo y la mano calculada la tapa.
export const DIBUJO = /* wgsl */`
struct Part { pos: vec4f, vel: vec4f, cx: vec4f, cy: vec4f, cz: vec4f };
struct Cam { view: mat4x4f, pr: vec4f, prm: vec4f, vid: vec4f, luz: vec4f, op: vec4f, md: vec4f };
// view: rejilla → cámara (en celdas) · pr=(fx, fy, cerca, lejos) · prm=(radio de partícula, escala de la profundidad, ancho, alto) · vid=(ancho y alto del vídeo en píxeles de pantalla, espejo, h en cm)
// luz=(dirección en cámara, fuerza): solo para la mano de mentira · op=(ver volumen, ver agua, cubitos, escala del grosor) · md=(profundidad del centro de la mano, hay mano, segundos desde el dibujo anterior, 0)
struct Cap { a: vec4f, b: vec4f };      // en cámara, en celdas
@group(0) @binding(0) var<uniform> cam: Cam;
@group(0) @binding(1) var<storage, read> parts: array<Part>;
@group(0) @binding(2) var<storage, read> surf: array<u32>;
@group(0) @binding(3) var<uniform> caps: array<Cap, 96>;
@group(0) @binding(4) var tMano: texture_2d<f32>;

fn aClip(p: vec3f) -> vec4f { let n = cam.pr.z; let f = cam.pr.w; return vec4f(p.x * cam.pr.x, p.y * cam.pr.y, (f * -p.z - n * f) / (f - n), -p.z); }

// ---- la mano: una caja por cápsula y el corte exacto del rayo con el cono redondeado ----
struct MO { @builtin(position) pos: vec4f, @location(0) @interpolate(flat) i: u32 };
@vertex fn vs_mano(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> MO {
  let c = caps[ii];
  var o: MO;
  o.i = ii;
  o.pos = vec4f(2.0, 2.0, 2.0, 1.0);
  let zn = -max(c.a.z + c.a.w, c.b.z + c.b.w);
  if (c.a.w <= 0.0 || zn < cam.pr.z) { return o; }
  let za = max(-c.a.z - c.a.w, cam.pr.z); let zb = max(-c.b.z - c.b.w, cam.pr.z);
  let a0 = min((c.a.xy - c.a.w) / za, (c.a.xy - c.a.w) / (-c.a.z + c.a.w)); let a1 = max((c.a.xy + c.a.w) / za, (c.a.xy + c.a.w) / (-c.a.z + c.a.w));
  let b0 = min((c.b.xy - c.b.w) / zb, (c.b.xy - c.b.w) / (-c.b.z + c.b.w)); let b1 = max((c.b.xy + c.b.w) / zb, (c.b.xy + c.b.w) / (-c.b.z + c.b.w));
  let q = mix(min(a0, b0), max(a1, b1), vec2f(f32(vi & 1u), f32(vi >> 1u)));
  o.pos = vec4f(q * cam.pr.xy, 0.5, 1.0);
  return o;
}
fn cono(rd: vec3f, pa: vec3f, pb: vec3f, ra: f32, rb: f32) -> vec4f {      // Íñigo Quílez: rayo desde el origen contra un cono redondeado
  let ba = pb - pa; let oa = -pa; let ob = -pb; let rr = ra - rb;
  let m0 = dot(ba, ba); let m1 = dot(ba, oa); let m2 = dot(ba, rd); let m3 = dot(rd, oa); let m5 = dot(oa, oa); let m6 = dot(ob, rd); let m7 = dot(ob, ob);
  let d2 = m0 - rr * rr;
  let k2 = d2 - m2 * m2; let k1 = d2 * m3 - m1 * m2 + m2 * rr * ra; let k0 = d2 * m5 - m1 * m1 + m1 * rr * ra * 2.0 - m0 * ra * ra;
  let h = k1 * k1 - k0 * k2;
  if (h > 0.0 && abs(k2) > 1e-6) {
    let t = (-sqrt(h) - k1) / k2; let y = m1 - ra * rr + t * m2;
    if (y > 0.0 && y < d2) { return vec4f(t, normalize(d2 * (oa + t * rd) - ba * y)); }
  }
  let h1 = m3 * m3 - m5 + ra * ra; let h2 = m6 * m6 - m7 + rb * rb;
  var r = vec4f(-1.0);
  if (h1 > 0.0) { let t = -m3 - sqrt(h1); r = vec4f(t, (oa + t * rd) / ra); }
  if (h2 > 0.0) { let t = -m6 - sqrt(h2); if (r.x < 0.0 || t < r.x) { r = vec4f(t, (ob + t * rd) / rb); } }
  return r;
}
struct FM { @location(0) c: vec4f, @builtin(frag_depth) z: f32 };
@fragment fn fs_mano(in: MO) -> FM {
  let q = vec2f(in.pos.x / cam.prm.z * 2.0 - 1.0, 1.0 - in.pos.y / cam.prm.w * 2.0) / cam.pr.xy;
  let rd = normalize(vec3f(q, -1.0));
  let c = caps[in.i];
  let r = cono(rd, c.a.xyz, c.b.xyz, c.a.w, max(c.b.w, 0.001));
  if (r.x <= 0.0) { discard; }
  let d = -rd.z * r.x;
  var o: FM;
  o.c = vec4f(r.yz, d - cam.md.x, 1.0 + f32(in.i));      // normal xy, profundidad relativa, cápsula
  let p = aClip(rd * r.x);
  o.z = p.z / p.w;
  return o;
}

// ---- partículas ----
struct VOut { @builtin(position) pos: vec4f, @location(0) uv: vec2f, @location(1) cz: f32, @location(2) @interpolate(flat) r: f32 };
fn mkv(pi: u32, vi: u32) -> VOut {
  let corner = vec2f(select(-1.0, 1.0, (vi & 1u) == 1u), select(-1.0, 1.0, (vi & 2u) == 2u));
  let p = parts[pi];
  let vc = (cam.view * vec4f(p.pos.xyz, 1.0)).xyz;
  // las gotas rápidas se estiran en su dirección, como en una foto
  let vv = (cam.view * vec4f(p.vel.xyz, 0.0)).xy / 120.0;
  let l = length(vv);
  let e = select(vec2f(1.0, 0.0), vv / max(l, 0.0001), l > 0.01);
  let k = 1.0 + min(l * 0.55, 2.2);
  let r = cam.prm.x * p.vel.w / sqrt(sqrt(k));
  let o2 = e * (corner.x * r * k) + vec2f(-e.y, e.x) * (corner.y * r);
  var o: VOut;
  o.pos = aClip(vc + vec3f(o2, 0.0));
  o.uv = corner;
  o.r = cam.prm.x * p.vel.w;
  o.cz = vc.z;
  if (p.pos.w < -0.5 || vc.z > -cam.pr.z * 1.5) { o.pos = vec4f(2.0, 2.0, 2.0, 1.0); }
  return o;
}
@vertex fn vs_surf(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> VOut { return mkv(surf[ii], vi); }
@vertex fn vs_todas(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> VOut { return mkv(ii, vi); }
@fragment fn fs_prof(in: VOut) -> @location(0) f32 {
  let r2 = dot(in.uv, in.uv);
  if (r2 > 1.0) { discard; }
  return -(in.cz + sqrt(max(1.0 - r2, 0.0)) * in.r);
}
@fragment fn fs_grosor(in: VOut) -> @location(0) vec4f {
  let r2 = dot(in.uv, in.uv);
  if (r2 > 1.0) { discard; }
  let m = textureLoad(tMano, vec2i(in.pos.xy * cam.op.w), 0);      // lo que cae por detrás de la mano no cuenta
  if (m.w > 0.5 && -in.cz > m.z + cam.md.x + 1.0) { discard; }
  return vec4f(2.0 * in.r * sqrt(max(1.0 - r2, 0.0)) * 0.42, 0.0, 0.0, 0.0);
}

// ---- cubitos: uno por partícula, como en piscina-voxels. Cada uno es un cuadrado en el que se corta el rayo con el cubo ----
struct QO { @builtin(position) pos: vec4f, @location(0) @interpolate(flat) c: vec3f, @location(1) @interpolate(flat) s: f32, @location(2) @interpolate(flat) tono: vec3f, @location(3) q: vec2f };
fn rampa(t: f32) -> vec3f {      // la misma idea que la piscina: azul hondo en calma, espuma al correr
  let a = vec3f(0.002, 0.054, 0.195); let b = vec3f(0.010, 0.397, 0.672); let c = vec3f(0.212, 0.791, 0.913); let d = vec3f(0.905, 1.0, 1.0);
  return mix(mix(a, b, clamp(t * 3.0, 0.0, 1.0)), mix(c, d, clamp(t * 3.0 - 2.0, 0.0, 1.0)), clamp(t * 3.0 - 1.0, 0.0, 1.0));
}
fn cubo(pi: u32, vi: u32) -> QO {
  let p = parts[pi];
  let vc = (cam.view * vec4f(p.pos.xyz, 1.0)).xyz;
  let s = 0.41 * (0.62 + 0.38 * p.vel.w) * max(p.vel.w, 1.0);
  let e = vec2f(select(-1.0, 1.0, (vi & 1u) == 1u), select(-1.0, 1.0, (vi & 2u) == 2u)) * s * 1.85;
  var o: QO;
  o.c = vc;
  o.s = s;
  let pt = vec3f(vc.xy + e, vc.z);
  o.pos = aClip(pt);
  o.q = pt.xy / -pt.z;
  let n = pcg2(pi);
  o.tono = rampa(clamp(length(p.vel.xyz) * cam.vid.w / 330.0 + 0.10 + 0.24 * n, 0.0, 1.0));
  if (p.pos.w < -0.5 || vc.z > -cam.pr.z * 1.5) { o.pos = vec4f(2.0, 2.0, 2.0, 1.0); }
  return o;
}
fn pcg2(v: u32) -> f32 { let s = v * 747796405u + 2891336453u; let w = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u; return f32((w >> 22u) ^ w) / 4294967296.0; }
@vertex fn vs_cubo(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> QO { return cubo(surf[ii], vi); }
@vertex fn vs_cubo2(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> QO { return cubo(ii, vi); }
struct FC { @location(0) c: vec4f, @builtin(frag_depth) z: f32 };
@fragment fn fs_cubo(in: QO) -> FC {
  let rd = vec3f(in.q, -1.0);
  let M = mat3x3f(cam.view[0].xyz, cam.view[1].xyz, cam.view[2].xyz);      // a los ejes del mundo: los cubos van a plomo
  let ro = -in.c * M;
  let d = rd * M;
  let inv = 1.0 / select(d, vec3f(1e-5), abs(d) < vec3f(1e-5));
  let t1 = (-sign(inv) * in.s - ro) * inv;
  let t2 = (sign(inv) * in.s - ro) * inv;
  let tn = max(max(t1.x, t1.y), t1.z);
  if (tn > min(min(t2.x, t2.y), t2.z)) { discard; }
  let u = abs((ro + d * tn) / in.s);
  var n = vec3f(0.0);
  var borde = 0.0;
  if (tn == t1.x) { n.x = -sign(d.x); borde = max(u.y, u.z); } else if (tn == t1.y) { n.y = -sign(d.y); borde = max(u.x, u.z); } else { n.z = -sign(d.z); borde = max(u.x, u.y); }
  var asoma = 0.0;      // borde limpio contra la mano
  let ro2 = max(1.0, cam.prm.w / 800.0);
  for (var i = 0; i < 5; i++) {
    let o = vec2f(f32(i & 1) * 2.0 - 1.0, f32(i >> 1u) * 2.0 - 1.0) * ro2 * select(1.0, 0.0, i == 4);
    let k = textureLoad(tMano, clamp(vec2i(in.pos.xy + o), vec2i(0), vec2i(cam.prm.zw) - vec2i(1)), 0);
    asoma += select(1.0, 1.0 - smoothstep(-0.25, 0.35, tn - k.z - cam.md.x), k.w > 0.5) * 0.2;
  }
  if (asoma < 0.02) { discard; }
  let luz = 0.50 + 0.62 * max(n.y, 0.0) + 0.16 * n.x + 0.10 * n.z;
  var o: FC;
  o.c = vec4f(sqrt(clamp(in.tono * luz + vec3f(0.10, 0.16, 0.18) * smoothstep(0.78, 0.95, borde) * (0.4 + max(n.y, 0.0)), vec3f(0.0), vec3f(1.0))), asoma);
  let p = aClip(rd * tn);
  o.z = p.z / p.w;
  return o;
}

@group(0) @binding(0) var src: texture_2d<f32>;
@group(0) @binding(1) var dst: texture_storage_2d<r32float, write>;
@group(0) @binding(2) var<uniform> bp: vec4f;
@compute @workgroup_size(8, 8) fn blur(@builtin(global_invocation_id) id: vec3u) {
  let dims = vec2i(textureDimensions(src));
  let p = vec2i(id.xy);
  if (p.x >= dims.x || p.y >= dims.y) { return; }
  let d0 = textureLoad(src, p, 0).r;
  if (d0 <= 0.0) { textureStore(dst, p, vec4f(0.0)); return; }
  let R = i32(bp.z);
  let dir = vec2i(i32(bp.x), i32(bp.y));
  let ss = max(bp.z * 0.5, 1.0);
  var sum = 0.0;
  var ws = 0.0;
  for (var k = -R; k <= R; k = k + 1) {
    let q = clamp(p + dir * k, vec2i(0), dims - vec2i(1));
    let d = textureLoad(src, q, 0).r;
    if (d <= 0.0) { continue; }
    let dd = d - d0;
    let w = exp(-f32(k * k) / (2.0 * ss * ss)) * exp(-(dd * dd) / (2.0 * bp.w * bp.w));
    sum += d * w;
    ws += w;
  }
  textureStore(dst, p, vec4f(sum / max(ws, 0.000001), 0.0, 0.0, 0.0));
}

// ---- composición ----
@group(0) @binding(0) var dT: texture_2d<f32>;
@group(0) @binding(1) var tT: texture_2d<f32>;
@group(0) @binding(2) var<uniform> c2: Cam;
@group(0) @binding(3) var smp: sampler;
@group(0) @binding(5) var video: texture_2d<f32>;
@group(0) @binding(6) var mini: texture_2d<f32>;
@group(0) @binding(7) var mM: texture_2d<f32>;
@group(0) @binding(8) var<uniform> capA: array<Cap, 96>;
@group(0) @binding(9) var<uniform> capB: array<Cap, 96>;
@group(0) @binding(10) var pel: texture_2d<f32>;
struct SV { @builtin(position) pos: vec4f };
// luz de la escena, sacada del propio vídeo: de qué lado viene, de qué color y cuánta
struct FO { @builtin(position) pos: vec4f, @location(0) @interpolate(flat) L: vec3f, @location(1) @interpolate(flat) col: vec3f, @location(2) @interpolate(flat) med: vec3f };
@vertex fn vs_full(@builtin(vertex_index) vi: u32) -> SV {
  var o: SV;
  o.pos = vec4f(f32((vi << 1u) & 2u) * 2.0 - 1.0, f32(vi & 2u) * 2.0 - 1.0, 0.0, 1.0);
  return o;
}
@vertex fn vs_final(@builtin(vertex_index) vi: u32) -> FO {
  var o: FO;
  o.pos = vec4f(f32((vi << 1u) & 2u) * 2.0 - 1.0, f32(vi & 2u) * 2.0 - 1.0, 0.0, 1.0);
  var s = vec3f(0.0); var b = vec3f(0.0); var g = vec2f(0.0); var w = 0.0; var t = 0.0;
  for (var i = 0; i < 64; i++) {
    let q = vec2i(i % 8, i / 8) * 3 + vec2i(1);
    let c = textureLoad(mini, q, 0).rgb; let c2l = c * c; let l = dot(c2l, vec3f(0.25, 0.65, 0.10));
    s += c2l / 64.0; let k = l * l; b += c2l * k; w += k; g += vec2f(f32(q.x) - 11.5, 11.5 - f32(q.y)) / 11.5 * k; t += l / 64.0;
  }
  b /= max(w, 1e-6); g /= max(w, 1e-6);
  if (c2.vid.z > 0.5) { g.x = -g.x; }
  let up = (c2.view * vec4f(0.0, 1.0, 0.0, 0.0)).xyz;
  o.L = normalize(up * 0.85 + vec3f(g.x * 1.4, g.y * 0.4, 0.12));      // casi siempre cae de arriba; el lado lo dice la imagen
  let lb = dot(b, vec3f(0.25, 0.65, 0.10));
  o.col = mix(vec3f(1.0), b / max(lb, 1e-3), 0.55) * clamp(0.22 + 1.1 * sqrt(lb), 0.3, 1.15);
  o.med = s;
  return o;
}
fn uvV(p: vec2f) -> vec2f {      // píxel de pantalla → vídeo (centrado, recortado y, en la frontal, en espejo)
  var u = (p - c2.prm.zw * 0.5) / c2.vid.xy + vec2f(0.5);
  if (c2.vid.z > 0.5) { u.x = 1.0 - u.x; }
  return u;
}
fn foto(p: vec2f) -> vec3f { let c = textureSampleLevel(video, smp, uvV(p), 0.0).rgb; return c * c; }      // a luz (gamma 2)
fn dsmp(p: vec2f) -> vec2f {      // reescalado bilateral de la profundidad: (profundidad, cobertura)
  let dimsI = vec2i(textureDimensions(dT));
  let q = p * c2.prm.y - vec2f(0.5);
  let b0 = vec2i(floor(q));
  let f = q - vec2f(b0);
  var d = array<f32, 4>(0.0, 0.0, 0.0, 0.0);
  var w = array<f32, 4>((1.0 - f.x) * (1.0 - f.y), f.x * (1.0 - f.y), (1.0 - f.x) * f.y, f.x * f.y);
  var cov = 0.0;
  var best = 0u;
  for (var i = 0u; i < 4u; i++) {
    d[i] = textureLoad(dT, clamp(b0 + vec2i(i32(i & 1u), i32(i >> 1u)), vec2i(0), dimsI - vec2i(1)), 0).r;
    if (d[i] > 0.0) { cov += w[i]; if (w[i] > w[best] || d[best] <= 0.0) { best = i; } }
  }
  if (d[best] <= 0.0) { return vec2f(0.0); }
  var sum = 0.0;
  var ws = 0.0;
  for (var i = 0u; i < 4u; i++) { if (d[i] > 0.0) { let dd = d[i] - d[best]; let wi = w[i] / (1.0 + dd * dd); sum += wi * d[i]; ws += wi; } }
  return vec2f(sum / max(ws, 0.000001), cov);
}
fn rayo(p: vec2f) -> vec3f { return vec3f(vec2f(p.x / c2.prm.z * 2.0 - 1.0, 1.0 - p.y / c2.prm.w * 2.0) / c2.pr.xy, -1.0); }
fn aPix(p: vec3f) -> vec2f { let n = p.xy * c2.pr.xy / max(-p.z, 0.1); return vec2f((n.x * 0.5 + 0.5) * c2.prm.z, (0.5 - n.y * 0.5) * c2.prm.w); }
fn entorno(R: vec3f, L: vec3f, luz: vec3f) -> vec3f {      // lo que se refleja: la propia escena, borrosa, y una ventana de luz arriba
  let u = vec2f(0.5 + R.x * 0.42 * select(1.0, -1.0, c2.vid.z > 0.5), 0.5 - R.y * 0.42);
  let c = textureSampleLevel(mini, smp, u, 0.0).rgb;
  let a = dot(R, L);
  return c * c * (1.0 + 1.2 * max(R.y, 0.0)) + luz * (smoothstep(0.84, 0.92, a) * 3.0 + smoothstep(0.2, 1.0, a) * 0.40);
}
fn mascara(p: vec2f) -> vec4f { return textureLoad(mM, clamp(vec2i(p), vec2i(0), vec2i(c2.prm.zw) - vec2i(1)), 0); }
// lo que el agua le hace a la luz que llega a la piel en P: sombra suave y cáusticas (donde la superficie se curva como una lente, la luz se junta)
fn paso(P: vec3f, L: vec3f) -> vec3f {
  var s = 0.0;
  for (var i = 0; i < 3; i++) { let q = P + L * (0.8 + 1.7 * f32(i)); s += textureSampleLevel(tT, smp, aPix(q) / c2.prm.zw, 0.0).r / 3.0; }
  if (s < 0.004) { return vec3f(1.0); }
  let q = aPix(P + L * 1.6); let e = max(2.0, 0.75 * c2.pr.y * c2.prm.w * 0.5 / max(-P.z, 1.0));
  let c = dsmp(q); if (c.y <= 0.0 || c.x >= -P.z) { return vec3f(1.0 - 0.20 * smoothstep(0.1, 2.2, s)); } let a = dsmp(q + vec2f(e, 0.0)); let b = dsmp(q - vec2f(e, 0.0)); let u = dsmp(q + vec2f(0.0, e)); let d = dsmp(q - vec2f(0.0, e));
  var k = 0.0;
  let cob = a.y * b.y * u.y * d.y * c.y;      // donde el agua se acaba no hay lente: se apaga poco a poco
  if (cob > 0.0) { let lap = clamp((a.x + b.x + u.x + d.x) * 0.25 - c.x, -0.5, 0.5); k = lap * smoothstep(0.45, 0.15, abs(lap)) * smoothstep(0.0, 1.0, cob) * smoothstep(0.0, 0.6, -P.z - c.x); }
  let f = smoothstep(0.1, 2.2, s);
  return vec3f(1.0 - 0.20 * f) + vec3f(1.0, 0.97, 0.90) * clamp(k * 4.5, -0.14, 0.75) * (0.25 + 0.75 * f);
}
// película de agua sobre la piel: se queda donde ha tocado, resbala despacio y se seca. Vive en pantalla, pero pegada a cada hueso de la mano
@fragment fn fs_pelicula(@builtin(position) fp: vec4f) -> @location(0) vec4f {
  let p = fp.xy / c2.prm.y;
  let m = mascara(p);
  if (m.w < 0.5) { return vec4f(0.0); }
  let dm = m.z + c2.md.x;
  let P = rayo(p) * dm;
  let i = u32(m.w + 0.5) - 1u;
  let A = capA[i]; let B = capB[i];
  let ba = A.b.xyz - A.a.xyz; let bb = B.b.xyz - B.a.xyz;
  let t = clamp(dot(P - A.a.xyz, ba) / max(dot(ba, ba), 1e-4), 0.0, 1.0);
  let o = P - (A.a.xyz + ba * t);
  let up = (c2.view * vec4f(0.0, 1.0, 0.0, 0.0)).xyz;
  var v = vec2f(0.0);
  if (B.a.w > 0.0) {
    let w = cross(normalize(ba + vec3f(1e-5)), normalize(bb + vec3f(1e-5)));
    let Q = B.a.xyz + bb * t + o + cross(w, o);
    let q0 = textureSampleLevel(pel, smp, aPix(Q) / c2.prm.zw, 0.0).rg;
    let q1 = textureSampleLevel(pel, smp, aPix(Q + up * (1.3 / c2.vid.w) * c2.md.z) / c2.prm.zw, 0.0).rg;      // resbala algo más de un centímetro por segundo
    if (q0.y > 0.25) { v = q0 / q0.y; }
    if (q0.y < 0.95) {      // la silueta estrena píxeles en cada movimiento: heredan de un poco más adentro
      let q2 = textureSampleLevel(pel, smp, aPix(Q - vec3f(m.xy, 0.0) * 0.9) / c2.prm.zw, 0.0).rg;
      if (q2.y > 0.25) { v.x = max(v.x, q2.x / q2.y); }
    }
    if (q1.y > 0.25) { v.x = max(v.x, q1.x / q1.y * exp(-c2.md.z * 1.1)); }
  }
  let s = textureLoad(dT, vec2i(fp.xy), 0).r;
  let toca = select(0.0, 1.0, s > 0.0 && s < dm + 0.4 && dm - s < 2.4);
  let x = v.x * exp(-c2.md.z / 16.0);
  return vec4f(max(x, mix(x, 1.0, toca * min(c2.md.z * 14.0, 1.0))), 1.0, 0.0, 0.0);
}
@fragment fn fs_final(in: FO) -> @location(0) vec4f {
  let p = in.pos.xy;
  let L0 = in.L;
  let luz = in.col;
  var col = foto(p);
  let m = textureLoad(mM, vec2i(p), 0);
  let hay = m.w > 0.5;
  let dm = m.z + c2.md.x;
  if (hay && c2.op.y > 0.5) {      // la piel: sombra y cáusticas del agua, y brillo donde está mojada
    let P = rayo(p) * dm;
    col *= paso(P, L0);
    let l0 = dot(col, vec3f(0.25, 0.65, 0.10));
    let r = max(1.5, c2.pr.y * c2.prm.w * 0.5 / dm);      // píxeles por celda
    // lo mojado se lee promediado: así acaba en un borde difuso, como en la piel, y no en un corte
    var w0 = textureSampleLevel(pel, smp, p / c2.prm.zw, 0.0).rg * 0.2;
    for (var i = 0; i < 8; i++) { let a = f32(i) * 2.399 + 0.4; w0 += textureSampleLevel(pel, smp, (p + vec2f(cos(a), sin(a)) * r * (0.25 + 0.09 * f32(i))) / c2.prm.zw, 0.0).rg * 0.1; }
    let w = smoothstep(0.10, 0.62, w0.x / max(w0.y, 0.01)) * smoothstep(0.02, 0.2, w0.y);
    if (w > 0.01) {
      // relieve de la piel, sacado del vídeo: con ocho muestras, para que cuenten las rayas y no el ruido de la cámara
      var gx = 0.0; var gy = 0.0; let k3 = vec3f(0.25, 0.65, 0.10); let e = r * 0.17;
      for (var i = -1; i <= 1; i += 2) { let j = f32(i) * e * 0.7;
        gx += 0.5 * dot(foto(p + vec2f(e, j)) - foto(p + vec2f(-e, j)), k3); gy += 0.5 * dot(foto(p + vec2f(j, e)) - foto(p + vec2f(j, -e)), k3); }
      var riz = vec2f(gx, -gy) * 1.3 / max(l0, 0.05); riz *= 0.6 / (0.6 + length(riz));
      var n2 = vec2f(0.0); var k2 = 0.0;
      for (var i = 0; i < 16; i++) { let a = f32(i) * 2.399; let q = mascara(p + vec2f(cos(a), sin(a)) * r * sqrt((f32(i) + 0.5) / 16.0) * 3.4); if (q.w > 0.5) { let k = exp(-abs(q.z - m.z) * 0.6); n2 += q.xy * k; k2 += k; } }
      n2 = select(m.xy, n2 / k2, k2 > 0.0) * 0.72;      // aplanada: las cápsulas del volumen no deben notarse en la piel
      // dos capas: un velo suave que sigue la forma de la mano y, solo dentro de él, destellos finos en las rayas.
      // Si cada raya refleja por su cuenta en toda la mano, la piel parece papel de aluminio
      let ns = vec3f(n2, sqrt(max(1.0 - dot(n2, n2), 0.02)));
      n2 -= riz; n2 *= min(1.0, 0.97 / max(length(n2), 1e-3));
      let n = vec3f(n2, sqrt(max(1.0 - dot(n2, n2), 0.02)));
      let V = normalize(-P);
      let Rs = reflect(-V, normalize(ns)); let R = reflect(-V, n);
      let med = max(dot(in.med, vec3f(0.25, 0.65, 0.10)), 0.02);
      var piel = mix(vec3f(l0), col, 1.22) * 0.80;                                   // mojada: más oscura y más viva
      piel += col * smoothstep(1.0, 2.6, l0 / med) * 0.35;                            // y lo que ya brillaba, brilla más
      let L1 = normalize(L0 * 0.75 + V);      // el reflejo de la habitación, que al mirar la palma de frente es el que hace brillar la piel
      let a0 = max(dot(Rs, L0), 0.0); let a1 = max(dot(Rs, L1), 0.0);
      var br = entorno(Rs, L0, luz) * (0.015 + 0.20 * pow(1.0 - max(ns.z, 0.0), 3.0)) + luz * (pow(a0, 14.0) * 0.08 + pow(a1, 22.0) * 0.03);
      br += luz * (pow(max(dot(R, L0), 0.0), 70.0) * smoothstep(0.55, 0.97, a0) * 0.60 + pow(max(dot(R, L1), 0.0), 90.0) * smoothstep(0.60, 0.98, a1) * 0.16);
      br *= smoothstep(0.35, 1.25, l0 / med) * mix(vec3f(1.0), col / max(l0, 0.01), 0.45);      // solo donde el vídeo dice que llega luz, y algo teñido de piel
      let tope = 1.7 * l0 + 1.2 * med;      // el brillo no puede deslumbrar en una habitación en penumbra
      piel += br * tope / (tope + dot(br, k3));
      col = mix(col, max(piel, vec3f(0.0)), w);
    }
  }
  if (c2.op.x > 0.0 && hay) {      // ?debug: el volumen encima del vídeo
    let n = vec3f(m.xy, sqrt(max(1.0 - dot(m.xy, m.xy), 0.0)));
    let i = (m.w - 1.0) - 48.0 * floor((m.w - 0.5) / 48.0);
    let tono = select(vec3f(1.0, 0.45, 0.2), vec3f(0.1, 0.8, 0.95), i < 14.5);
    col = mix(col, tono * tono * (0.12 + 0.88 * max(dot(n, normalize(vec3f(0.3, 0.7, 0.6))), 0.0)), c2.op.x);
  }
  if (c2.op.y > 0.5 && c2.op.z < 0.5) {
    let s = dsmp(p);
    // cuánto asoma el agua por delante de la mano: con varias muestras alrededor y desvaneciéndose al tocar la piel, para que el borde no salga recortado
    var asoma = 0.0;
    let ro = max(1.0, c2.prm.w / 700.0);
    for (var i = 0; i < 9; i++) {
      let o = vec2f(f32(i % 3 - 1), f32(i / 3 - 1)) * ro;
      let k = textureLoad(mM, clamp(vec2i(p + o), vec2i(0), vec2i(c2.prm.zw) - vec2i(1)), 0);
      asoma += select(1.0, 1.0 - smoothstep(-1.10, -0.22, s.x - k.z - c2.md.x), k.w > 0.5) / 9.0;      // una capa muy fina ya no es agua: es piel mojada
    }
    let a = smoothstep(0.15, 0.85, s.y) * asoma;
    if (a > 0.003 && s.x > 0.0) {
      let P0 = rayo(p) * s.x;
      let e = max(1.0, 0.5 / c2.prm.y);
      var dx = vec3f(1.0, 0.0, 0.0);
      var dy = vec3f(0.0, 1.0, 0.0);
      let r = dsmp(p + vec2f(e, 0.0)); let l = dsmp(p - vec2f(e, 0.0)); let u = dsmp(p - vec2f(0.0, e)); let b = dsmp(p + vec2f(0.0, e));
      if (r.x > 0.0 && (l.x <= 0.0 || abs(r.x - s.x) < abs(l.x - s.x))) { dx = rayo(p + vec2f(e, 0.0)) * r.x - P0; } else if (l.x > 0.0) { dx = P0 - rayo(p - vec2f(e, 0.0)) * l.x; }
      if (u.x > 0.0 && (b.x <= 0.0 || abs(u.x - s.x) < abs(b.x - s.x))) { dy = rayo(p - vec2f(0.0, e)) * u.x - P0; } else if (b.x > 0.0) { dy = P0 - rayo(p + vec2f(0.0, e)) * b.x; }
      let n = normalize(cross(dx, dy));
      let V = normalize(-P0);
      let ndv = clamp(dot(n, V), 0.0, 1.0);
      let F = 0.03 + 0.97 * pow(1.0 - ndv, 4.0);      // algo más que el agua real: en un móvil, sin reflejos no se lee
      let th = textureSampleLevel(tT, smp, p / c2.prm.zw, 0.0).r;
      // refracción: el rayo se dobla y sigue hasta la piel que hay debajo (o un par de cm si no hay mano detrás)
      let T = refract(-V, n, 0.752);
      let L = select(clamp(th, 1.0, 2.6), 2.6 * (1.0 - exp(-max(dm - s.x, 0.15) / 2.6)), hay && dm > s.x);      // con tope: un chorro que pasa lejos de la mano no debe traer la imagen de la otra punta
      let q = P0 + T * (L / max(-T.z, 0.3));
      let pq = aPix(q);
      var fondo = foto(pq);
      if (hay && dm > s.x) { fondo *= paso(rayo(p) * dm, L0) * 1.04; }
      // grosor: hasta la piel si hay mano debajo; el agua de verdad casi no tiñe, solo enfría un poco
      let cm = min(select(th * 0.35, L, hay && dm > s.x), 9.0 / c2.vid.w) * c2.vid.w;
      let tr = exp(-cm * vec3f(0.034, 0.013, 0.010));
      var agua = fondo * tr * 0.97 + vec3f(0.012, 0.030, 0.034) * (1.0 - tr.r);
      agua = mix(agua, entorno(reflect(-V, n), L0, luz), F);
      agua += luz * pow(max(dot(reflect(-V, n), L0), 0.0), 220.0) * 4.0 * smoothstep(0.9, 1.0, s.y) * smoothstep(0.12, 0.45, ndv);
      col = mix(col, agua, a);
    }
  }
  return vec4f(sqrt(clamp(col, vec3f(0.0), vec3f(1.0))), 1.0);
}
// vídeo reducido (reflejos y color de la luz)
@fragment fn fs_mini(@builtin(position) fp: vec4f) -> @location(0) vec4f {
  let d = vec2f(24.0, 24.0);
  var s = vec3f(0.0);
  for (var i = 0; i < 36; i++) { s += textureSampleLevel(video, smp, (fp.xy + vec2f(f32(i % 6), f32(i / 6)) / 2.0 - vec2f(1.25)) / d, 0.0).rgb; }
  return vec4f(s / 36.0, 1.0);
}
// la mano de mentira, para probar sin cámara: piel, luz de ventana y un fondo tranquilo
@fragment fn fs_falsa(@builtin(position) fp: vec4f) -> @location(0) vec4f {
  let uv = fp.xy / c2.prm.zw;
  let g = uv - vec2f(0.68, 0.22);
  var col = mix(vec3f(0.060, 0.085, 0.082), vec3f(0.34, 0.36, 0.30), exp(-dot(g, g) * 2.6)) * (1.0 - 0.25 * uv.y);
  let bk = length(g * vec2f(1.0, 0.8)); col += vec3f(0.20, 0.18, 0.13) * smoothstep(0.17, 0.10, bk);
  let m = textureLoad(mM, vec2i(fp.xy), 0);
  if (m.w > 0.5) {
    // normal algo suavizada con las vecinas para que no se vean las costuras
    var n2 = vec2f(0.0); var w = 0.0; var oc = 0.0;
    for (var i = 0; i < 25; i++) { let o = vec2i(i % 5 - 2, i / 5 - 2) * i32(max(c2.prm.w / 300.0, 1.0)); let q = textureLoad(mM, clamp(vec2i(fp.xy) + o, vec2i(0), vec2i(c2.prm.zw) - 1), 0); if (q.w > 0.5) { let k = exp(-abs(q.z - m.z) * 1.2); n2 += q.xy * k; w += k; oc += clamp(m.z - q.z, 0.0, 3.0) / 25.0; } }
    n2 /= w;
    let n = normalize(vec3f(n2, sqrt(max(1.0 - dot(n2, n2), 0.02))));
    let L = normalize(c2.luz.xyz);
    let dl = dot(n, L);
    let piel = vec3f(0.60, 0.33, 0.235);
    let dif = clamp((dl + 0.35) / 1.35, 0.0, 1.0);
    col = piel * (vec3f(0.95, 0.90, 0.82) * dif + vec3f(0.17, 0.12, 0.11)) * (1.0 - 0.22 * min(oc, 1.6)) + vec3f(0.35, 0.10, 0.05) * smoothstep(0.35, -0.25, dl) * 0.12;
    col += vec3f(0.05) * pow(max(dot(reflect(vec3f(0.0, 0.0, -1.0), n), L), 0.0), 14.0);
  }
  return vec4f(sqrt(clamp(col, vec3f(0.0), vec3f(1.0))), 1.0);
}
`;
