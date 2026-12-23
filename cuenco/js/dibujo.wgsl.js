// Dibujo en espacio de pantalla, a partir del de oleaje-realista: profundidad de las partículas → filtro bilateral → superficie.
// Lo nuevo: el agua refracta el vídeo y la mano calculada la tapa.
export const DIBUJO = /* wgsl */`
struct Part { pos: vec4f, vel: vec4f, cx: vec4f, cy: vec4f, cz: vec4f };
struct Cam { view: mat4x4f, pr: vec4f, prm: vec4f, vid: vec4f, luz: vec4f, op: vec4f, md: vec4f };
// view: rejilla → cámara (en celdas) · pr=(fx, fy, cerca, lejos) · prm=(radio de partícula, escala de la profundidad, ancho, alto) · vid=(ancho y alto del vídeo en píxeles de pantalla, espejo, h en cm)
// luz=(dirección en cámara, fuerza) · op=(ver volumen, ver agua, piel falsa, tiempo) · md=(profundidad del centro de la mano, hay mano, 0, 0)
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
  o.c = vec4f(r.yz, d - cam.md.x, 1.0 + f32(in.i % 48u));      // normal xy, profundidad relativa, cápsula
  let p = aClip(rd * r.x);
  o.z = p.z / p.w;
  return o;
}

// ---- partículas ----
struct VOut { @builtin(position) pos: vec4f, @location(0) uv: vec2f, @location(1) cz: f32 };
fn mkv(pi: u32, vi: u32) -> VOut {
  let corner = vec2f(select(-1.0, 1.0, (vi & 1u) == 1u), select(-1.0, 1.0, (vi & 2u) == 2u));
  let p = parts[pi];
  let vc = (cam.view * vec4f(p.pos.xyz, 1.0)).xyz;
  // las gotas rápidas se estiran en su dirección, como en una foto
  let vv = (cam.view * vec4f(p.vel.xyz, 0.0)).xy / 120.0;
  let l = length(vv);
  let e = select(vec2f(1.0, 0.0), vv / max(l, 0.0001), l > 0.01);
  let k = 1.0 + min(l * 0.55, 2.2);
  let r = cam.prm.x / sqrt(sqrt(k));
  let o2 = e * (corner.x * r * k) + vec2f(-e.y, e.x) * (corner.y * r);
  var o: VOut;
  o.pos = aClip(vc + vec3f(o2, 0.0));
  o.uv = corner;
  o.cz = vc.z;
  if (p.pos.w < -0.5 || vc.z > -cam.pr.z * 1.5) { o.pos = vec4f(2.0, 2.0, 2.0, 1.0); }
  return o;
}
@vertex fn vs_surf(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> VOut { return mkv(surf[ii], vi); }
@vertex fn vs_todas(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> VOut { return mkv(ii, vi); }
@fragment fn fs_prof(in: VOut) -> @location(0) f32 {
  let r2 = dot(in.uv, in.uv);
  if (r2 > 1.0) { discard; }
  return -(in.cz + sqrt(max(1.0 - r2, 0.0)) * cam.prm.x);
}
@fragment fn fs_grosor(in: VOut) -> @location(0) vec4f {
  let r2 = dot(in.uv, in.uv);
  if (r2 > 1.0) { discard; }
  let m = textureLoad(tMano, vec2i(in.pos.xy * cam.op.w), 0);      // lo que cae por detrás de la mano no cuenta
  if (m.w > 0.5 && -in.cz > m.z + cam.md.x + 1.0) { discard; }
  return vec4f(2.0 * cam.prm.x * sqrt(max(1.0 - r2, 0.0)) * 0.42, 0.0, 0.0, 0.0);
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
struct SV { @builtin(position) pos: vec4f };
@vertex fn vs_full(@builtin(vertex_index) vi: u32) -> SV {
  var o: SV;
  o.pos = vec4f(f32((vi << 1u) & 2u) * 2.0 - 1.0, f32(vi & 2u) * 2.0 - 1.0, 0.0, 1.0);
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
fn entorno(R: vec3f) -> vec3f {      // lo que se refleja: la propia escena, borrosa, y una ventana de luz arriba
  let u = vec2f(0.5 + R.x * 0.42 * select(1.0, -1.0, c2.vid.z > 0.5), 0.5 - R.y * 0.42);
  let c = textureSampleLevel(mini, smp, u, 0.0).rgb;
  let L = normalize(c2.luz.xyz);
  let a = dot(R, L);
  return c * c * (1.0 + 1.2 * max(R.y, 0.0)) + c2.luz.w * (smoothstep(0.86, 0.93, a) * 2.6 + smoothstep(0.2, 1.0, a) * 0.5);
}
@fragment fn fs_final(@builtin(position) fp: vec4f) -> @location(0) vec4f {
  let p = fp.xy;
  var col = foto(p);
  let m = textureLoad(mM, vec2i(p), 0);
  let hay = m.w > 0.5;
  let dm = m.z + c2.md.x;
  if (c2.op.x > 0.0 && hay) {      // ?debug: el volumen encima del vídeo
    let n = vec3f(m.xy, sqrt(max(1.0 - dot(m.xy, m.xy), 0.0)));
    let i = m.w - 1.0;
    let tono = select(vec3f(1.0, 0.45, 0.2), vec3f(0.1, 0.8, 0.95), i < 14.5);
    col = mix(col, tono * tono * (0.12 + 0.88 * max(dot(n, normalize(vec3f(0.3, 0.7, 0.6))), 0.0)), c2.op.x);
  }
  if (c2.op.y > 0.5) {
    let s = dsmp(p);
    // cuánto asoma el agua por delante de la mano: con varias muestras alrededor y desvaneciéndose al tocar la piel, para que el borde no salga recortado
    var asoma = 0.0;
    let ro = max(1.0, c2.prm.w / 700.0);
    for (var i = 0; i < 9; i++) {
      let o = vec2f(f32(i % 3 - 1), f32(i / 3 - 1)) * ro;
      let k = textureLoad(mM, clamp(vec2i(p + o), vec2i(0), vec2i(c2.prm.zw) - vec2i(1)), 0);
      asoma += select(1.0, 1.0 - smoothstep(-0.75, 0.15, s.x - k.z - c2.md.x), k.w > 0.5) / 9.0;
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
      let L = select(clamp(th, 1.0, 6.0), clamp(dm - s.x, 0.15, 9.0), hay && dm > s.x);
      let q = P0 + T * (L / max(-T.z, 0.3));
      let fondo = foto(aPix(q));
      // grosor: hasta la piel si hay mano debajo; el agua de verdad casi no tiñe, solo enfría un poco
      let cm = min(select(th * 0.35, L, hay && dm > s.x), 9.0 / c2.vid.w) * c2.vid.w;
      let tr = exp(-cm * vec3f(0.050, 0.016, 0.011));
      var agua = fondo * tr * 0.97 + vec3f(0.012, 0.030, 0.034) * (1.0 - tr.r);
      agua = mix(agua, entorno(reflect(-V, n)), F);
      agua += c2.luz.w * vec3f(1.0, 0.98, 0.94) * pow(max(dot(reflect(-V, n), normalize(c2.luz.xyz)), 0.0), 260.0) * 2.0 * smoothstep(0.9, 1.0, s.y) * smoothstep(0.12, 0.45, ndv);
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
