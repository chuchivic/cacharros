// Todos los sombreadores. Literales siempre en coma flotante y nada de hashes con seno.
const CAB = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DShadow;
const float N = 256.0;
`;

/** Altura suave (B-spline cúbica) leída de la textura de celdas: valor y derivadas. */
const ALTURA = `
uniform sampler2D tA, tA0; uniform float uMez;
float crudo(ivec2 p) { p = clamp(p, ivec2(0), ivec2(255)); return mix(texelFetch(tA0, p, 0).r, texelFetch(tA, p, 0).r, uMez); }
void pesos(float t, out vec4 w, out vec4 d) {
  float t2 = t * t, t3 = t2 * t;
  w = vec4(1.0 - 3.0 * t + 3.0 * t2 - t3, 4.0 - 6.0 * t2 + 3.0 * t3, 1.0 + 3.0 * t + 3.0 * t2 - 3.0 * t3, t3) / 6.0;
  d = vec4(-1.0 + 2.0 * t - t2, -4.0 * t + 3.0 * t2, 1.0 + 2.0 * t - 3.0 * t2, t2) * 0.5;
}
vec3 altura3(vec2 p) {
  vec2 c = clamp(p, vec2(0.0), vec2(N)) - 0.5; vec2 f = floor(c); ivec2 i = ivec2(f); vec2 t = c - f;
  vec4 wx, dx, wy, dy; pesos(t.x, wx, dx); pesos(t.y, wy, dy);
  vec3 r = vec3(0.0);
  for (int y = 0; y < 4; y++) {
    vec4 q = vec4(crudo(i + ivec2(-1, y - 1)), crudo(i + ivec2(0, y - 1)), crudo(i + ivec2(1, y - 1)), crudo(i + ivec2(2, y - 1)));
    float a = dot(q, wx); r += vec3(a * wy[y], dot(q, dx) * wy[y], a * dy[y]);
  }
  return r;
}
`;

const RUIDO = `
uniform sampler2D tR;
vec4 ruido(vec2 p) { return texture(tR, p); }
vec4 grano(vec2 p) { return 0.5 * (texture(tR, vec2(p.x * 0.8 - p.y * 0.6, p.x * 0.6 + p.y * 0.8) * 0.087) + texture(tR, vec2(p.x * 0.28 + p.y * 0.96, p.y * 0.28 - p.x * 0.96) * 0.137 + 0.31)); }   // dos giros: no se le ve la repetición
`;

/** El trozo de tarta: qué lado del corte es cada punto y cuánto se aparta la porción. */
const TARTA = `
uniform vec4 uTarta;   // centro x, z, ángulo, medio ángulo
uniform float uSepara; // 0 = entera
uniform int uParte;    // 0 todo, 1 porción, 2 resto
bool enPorcion(vec2 p) { vec2 d = p - uTarta.xy; float c = cos(uTarta.z), s = sin(uTarta.z); vec2 q = vec2(d.x * c + d.y * s, -d.x * s + d.y * c); return abs(atan(q.y, q.x)) < uTarta.w; }
uniform vec4 uMov;     // la porción, como cuerpo rígido: desplazamiento x, z, alto y giro
vec3 gira(vec3 n) { float c = cos(uMov.w), s = sin(uMov.w); return vec3(n.x * c - n.z * s, n.y, n.x * s + n.z * c); }
vec3 mueve(vec3 p) { vec3 q = gira(p - vec3(uTarta.x, 0.0, uTarta.y)); return q + vec3(uTarta.x + uMov.x, uMov.z, uTarta.y + uMov.y); }
`;

const LUZ = `
uniform vec3 uSol, uOjo; uniform mat4 uSombraM; uniform sampler2DShadow tSombra; uniform float uTexelS, uTormenta, uFlash, uMapa; uniform vec2 uFoco;
float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
float sombra(vec3 p, vec3 n) {
  float ra = 1.0 - max(dot(n, uSol), 0.0);
  vec4 s = uSombraM * vec4(p + n * (0.5 + 760.0 * uTexelS * (0.6 + 2.2 * ra)) + uSol * 0.35, 1.0); vec3 q = s.xyz * 0.5 + 0.5;
  if (q.x < 0.0 || q.y < 0.0 || q.x > 1.0 || q.y > 1.0) return 1.0;
  float a = ign(gl_FragCoord.xy) * 6.2831853, v = 0.0;
  for (int i = 0; i < PCF; i++) {
    float r = sqrt((float(i) + 0.5) / float(PCF)) * 2.4, t = a + float(i) * 2.399963;
    v += texture(tSombra, vec3(q.xy + vec2(cos(t), sin(t)) * r * uTexelS, q.z - 0.0009));
  }
  return v / float(PCF);
}
const vec3 SOL = vec3(1.0, 0.82, 0.6);
vec3 ilumina(vec3 c, vec3 n, float sh, float ao) {
  float nl = max(dot(n, uSol), 0.0) * sh;
  vec3 cielo = mix(vec3(0.42, 0.34, 0.29), vec3(0.5, 0.56, 0.66), n.y * 0.5 + 0.5);
  float ten = 1.0 - 0.62 * uTormenta;
  vec3 l = SOL * nl * 2.9 * ten + cielo * ao * (0.62 - 0.18 * uTormenta) + vec3(0.8, 0.88, 1.0) * uFlash * (0.4 + max(n.y, 0.0));
  return c * l;
}
vec3 tono(vec3 x) { x *= 0.82; x = (x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14); return pow(clamp(x, 0.0, 1.0), vec3(1.0 / 2.2)); }
float desenfoque(vec3 p) { float d = distance(p, uOjo); return clamp(0.5 + (d - uFoco.x) / uFoco.x * uFoco.y, 0.0, 1.0); }
`;

/** Color de la roca y de la tierra, para la superficie y para los cortes. */
const MATERIA = `
uniform sampler2D tCapas;
vec4 roca(vec3 p, float off, float dura) {
  vec4 r = ruido(p.xz * 0.012 + p.y * 0.003);
  float u = p.y - off + (r.r - 0.5) * 1.1 + (ruido(p.xz * 0.05).g - 0.5) * 0.35;
  vec4 c = texture(tCapas, vec2((u + 100.0) / 400.0, 0.5));
  float veta = ruido(vec2(u * 0.33, (p.x + p.z) * 0.004)).b;
  float fina = ruido(vec2(u * 1.7, (p.x - p.z) * 0.01)).a;
  c.rgb *= 0.8 + 0.28 * veta + 0.16 * fina;
  vec3 bas = vec3(0.1, 0.1, 0.12) * (0.75 + 0.6 * ruido(p.xz * 0.06 + p.y * 0.11).g);
  return vec4(mix(c.rgb, bas, smoothstep(0.1, 0.75, dura)), max(c.a, dura));
}
vec3 tierra(vec3 p) { float n = ruido(p.xz * 0.045).r, m = ruido(p.xz * 0.21 + 0.3).g; return mix(vec3(0.42, 0.29, 0.17), vec3(0.6, 0.45, 0.27), n) * (0.82 + 0.32 * m); }
`;

export const quad = `${CAB}
out vec2 uv; void main() { vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)); uv = p; gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }`;

// ---------- Preparación ----------

/** De las celdas crudas a texturas filtrables. Extiende el nivel del agua por la orilla seca. */
export const agua1 = `${CAB}
uniform sampler2D tA, tA0; uniform float uMez; in vec2 uv; out vec4 o;
vec4 A(ivec2 p) { p = clamp(p, ivec2(0), ivec2(255)); return mix(texelFetch(tA0, p, 0), texelFetch(tA, p, 0), uMez); }
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy); vec4 a = A(p);
  if (a.g > 0.035) { o = vec4(a.g, a.ba, 1.0); return; }
  float s = 0.0, w = 0.0; vec2 v = vec2(0.0);
  for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) {
    vec4 c = A(p + ivec2(x, y));
    if (c.g > 0.035) { float k = 1.0 / float(x * x + y * y); k *= k; s += (c.r + c.g) * k; v += c.ba * k; w += k; }
  }
  if (w > 0.0) o = vec4(clamp(s / w - a.r, -12.0, -0.02), v / w, 0.0); else o = vec4(-1.5, 0.0, 0.0, 0.0);
}`;

export const tierra1 = `${CAB}
uniform sampler2D tB, tC; layout(location = 0) out vec4 o0; layout(location = 1) out vec4 o1;
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy); vec4 b = texelFetch(tB, p, 0), c = texelFetch(tC, p, 0);
  float campo = floor(b.g * 0.5 + 0.001); float v = b.g - campo * 2.0; campo = min(campo, 1.0) * 4.0;
  o0 = vec4(b.r, v, b.b, b.a); o1 = vec4(c.r, c.g, c.a, campo);
}`;

/** Normal y oclusión del terreno. */
export const relieve2 = `${CAB}${ALTURA}
in vec2 uv; out vec4 o;
void main() {
  vec2 p = uv * N; vec3 h = altura3(p); vec3 n = normalize(vec3(-h.y, 1.0, -h.z));
  float oc = 0.0, cav = 0.0;
  for (int a = 0; a < 8; a++) {
    float t = float(a) * 0.785398 + 0.35; vec2 d = vec2(cos(t), sin(t)); float m = 0.0;
    for (int r = 0; r < 4; r++) { float l = r == 0 ? 1.6 : r == 1 ? 4.0 : r == 2 ? 9.0 : 20.0; float q = crudo(ivec2(p + d * l)) - h.x; m = max(m, q / sqrt(q * q + l * l)); if (r == 0) cav += q; }
    oc += m;
  }
  o = vec4(n.x, n.z, pow(1.0 - oc / 8.0, 1.35), clamp(0.5 + cav * 0.06, 0.0, 1.0));
}`;

/** Superficie del agua a más resolución: calado, pendiente y espuma. */
export const agua2 = `${CAB}${ALTURA}
uniform sampler2D tW; in vec2 uv; layout(location = 0) out vec4 o; layout(location = 1) out vec4 o1;
vec4 W(ivec2 p) { return texelFetch(tW, clamp(p, ivec2(0), ivec2(255)), 0); }
void main() {
  vec2 c = uv * N - 0.5, f = floor(c), t = c - f; ivec2 i = ivec2(f);
  vec4 wx, dx, wy, dy; pesos(t.x, wx, dx); pesos(t.y, wy, dy);
  float d = 0.0, s = 0.0; vec2 g = vec2(0.0), v = vec2(0.0);
  for (int y = 0; y < 4; y++) for (int x = 0; x < 4; x++) {
    ivec2 q = i + ivec2(x - 1, y - 1); vec4 a = W(q); float e = crudo(q) + a.x;
    float w = wx[x] * wy[y]; d += a.x * w; v += a.yz * w; s += a.w * w; g += e * vec2(dx[x] * wy[y], wx[x] * dy[y]);
  }
  // Un hilo de una celda se perdería al suavizar: se mezcla con la lectura directa
  vec4 l = mix(mix(W(i), W(i + ivec2(1, 0)), t.x), mix(W(i + ivec2(0, 1)), W(i + ivec2(1, 1)), t.x), t.y);
  d = max(d, min(l.x, 0.35)); v = mix(v, l.yz, 0.5);
  float ve = length(v), pe = length(g);
  float esp = smoothstep(2.1, 3.9, ve) * 0.75 + smoothstep(0.35, 1.4, pe) * step(0.3, ve);
  o = vec4(d, g, clamp(esp, 0.0, 1.3)); o1 = vec4(v, s, 0.0);
}`;

// ---------- El bloque ----------

export const terrenoV = `${CAB}${ALTURA}${TARTA}
layout(location = 0) in vec2 aUV; uniform mat4 uVP; out vec3 vP; out vec2 vUV;
void main() { vec2 p = aUV * N; vec3 q = vec3(p.x, altura3(p).x, p.y); vP = q; vUV = aUV; if (uParte == 1) q = mueve(q); gl_Position = uVP * vec4(q, 1.0); }`;

export const terrenoF = (d) => `${CAB}#define PCF ${d.pcf}
${RUIDO}${TARTA}${LUZ}${MATERIA}
uniform sampler2D tN, tW2, tT, tO, tB; uniform vec4 uPincel, uTrazo; uniform float uTiempo, uCotaNieve, uMar, uTipo;
in vec3 vP; in vec2 vUV; out vec4 o;
float linea(float h, float paso, float ancho) { float f = h / paso, w = fwidth(f); return 1.0 - smoothstep(0.0, w * ancho + 1e-5, abs(fract(f - 0.5) - 0.5)); }
void main() {
  if (uParte != 0 && enPorcion(vP.xz) != (uParte == 1)) discard;
  vec4 nn = texture(tN, vUV), w = texture(tW2, vUV), t = texture(tT, vUV), oo = texture(tO, vUV);
  vec3 n = vec3(nn.x, sqrt(max(0.0, 1.0 - dot(nn.xy, nn.xy))), nn.y); float ao = nn.z, pend = 1.0 - n.y;
  vec4 r0 = ruido(vP.xz * 0.019), r1 = ruido(vec2(vP.x * 0.8 + vP.z * 0.6, vP.z * 0.8 - vP.x * 0.6) * 0.041), r2 = grano(vP.xz); r2 = clamp((r2 - 0.5) * 1.5 + 0.5, 0.0, 1.0);
  vec4 r3 = grano(vP.zx * 4.3 + 7.0) - 0.5;   // el grano que solo se ve con la nariz pegada
  // Roca en lo empinado o donde no queda suelo; el detalle de los estratos sale por píxel
  vec4 rk = roca(vP, oo.r, oo.g);
  float suelo = smoothstep(0.02, 0.3, t.r + (r1.g - 0.5) * 0.18) * (1.0 - smoothstep(0.42, 0.62, pend + (r1.r - 0.5) * 0.14));
  vec3 gr = tierra(vP);
  float cauce = smoothstep(-1.0, 0.1, w.x);
  gr = mix(gr, vec3(0.62, 0.55, 0.44) * (0.78 + 0.45 * r2.r), cauce * 0.7);
  if (uMar > 0.0) gr = mix(gr, vec3(0.74, 0.64, 0.45) * (0.9 + 0.15 * r2.g), 1.0 - smoothstep(uMar + 0.3, uMar + 1.5 + r0.g, vP.y));
  vec3 c = mix(rk.rgb, gr, suelo);
  // micro relieve
  vec2 mg = (r2.xy - 0.5) * mix(0.75, 0.34, suelo) + (r1.zw - 0.5) * mix(0.5, 0.14, suelo) + r3.xy * 0.9;
  float hs = uMapa > 0.5 ? 0.0 : 1.0; n = normalize(n + vec3(mg.x, 0.0, mg.y) * hs);
  // verde
  float ve = clamp(t.g * 1.25 + (r1.a - 0.5) * 0.35, 0.0, 1.0) * smoothstep(0.02, 0.25, t.g);
  vec3 hierba = mix(vec3(0.27, 0.23, 0.095), vec3(0.092, 0.135, 0.04), clamp(t.g * 0.75 + r0.r * 0.7 - 0.3, 0.0, 1.0)) * (0.55 + 0.9 * r2.b);
  c = mix(c, hierba, ve * (1.0 - 0.55 * smoothstep(0.35, 0.6, pend)));
  c = mix(c, vec3(0.05, 0.075, 0.028) * (0.6 + 0.8 * r2.b), smoothstep(0.2, 0.75, t.b) * 0.8);
  // campos de labor
  float labor = smoothstep(1.4, 2.2, oo.a);
  if (labor > 0.0) {
    int kk = int(floor(texelFetch(tB, clamp(ivec2(vP.xz), ivec2(0), ivec2(255)), 0).g * 0.5 + 0.001)); vec2 e = kk <= 1 ? vec2(1.0, 0.35) : kk == 2 ? vec2(-0.3, 1.0) : kk == 3 ? vec2(0.7, 0.7) : vec2(1.0, -0.6);
    vec3 cc = kk <= 1 ? vec3(0.42, 0.29, 0.085) : kk == 2 ? vec3(0.15, 0.19, 0.045) : kk == 3 ? vec3(0.2, 0.115, 0.055) : vec3(0.27, 0.25, 0.08);
    float s = sin(dot(vP.xz, normalize(e)) * 8.0); c = mix(c, cc * (0.8 + 0.25 * s + 0.4 * r2.g), labor * 0.92);
  }
  // nieve
  float ni = smoothstep(0.03, 0.22, oo.b + (r1.r - 0.5) * 0.1) * (1.0 - smoothstep(0.35, 0.6, pend)); c = mix(c, vec3(0.9, 0.92, 0.96), ni);
  c *= 1.0 + r3.z * 0.75;
  // mojado
  float mj = smoothstep(-0.45, 0.02, w.x); c *= 1.0 - 0.42 * mj * (1.0 - ni);
  c *= 0.62 + 0.76 * nn.w;
  vec3 p = vP, ng = vec3(nn.x, sqrt(max(0.0, 1.0 - dot(nn.xy, nn.xy))), nn.y); if (uParte == 1) { p = mueve(p); n = gira(n); ng = gira(ng); }
  float sh = sombra(p, ng);
  vec3 l = ilumina(c, n, sh, ao);
  // brillo húmedo
  vec3 v = normalize(uOjo - p), hv = normalize(v + uSol); l += SOL * pow(max(dot(n, hv), 0.0), 60.0) * mj * sh * 0.5;
  vec3 s = tono(l);
  if (uMapa > 0.001) {
    // De lejos la maqueta se vuelve mapa: tinta hipsométrica, sombreado a lápiz y curvas de nivel
    float z = vP.y; vec3 m = mix(vec3(0.80, 0.83, 0.67), vec3(0.93, 0.87, 0.70), smoothstep(8.0, 34.0, z)); m = mix(m, vec3(0.86, 0.71, 0.53), smoothstep(30.0, 62.0, z)); m = mix(m, vec3(0.97, 0.95, 0.92), smoothstep(64.0, 92.0, z));
    m = mix(m, vec3(0.62, 0.72, 0.50), smoothstep(0.2, 0.7, t.b) * 0.65); m = mix(m, vec3(0.95, 0.88, 0.62), step(2.0, oo.a) * 0.6);
    vec3 nb = vec3(nn.x, sqrt(max(0.0, 1.0 - dot(nn.xy, nn.xy))), nn.y);
    float sb = dot(nb, normalize(vec3(-0.55, 0.62, -0.55))); m *= 0.62 + 0.46 * smoothstep(-0.1, 1.0, sb) + 0.06 * ao;
    float seca = 1.0 - smoothstep(-0.1, 0.1, w.x);
    m = mix(m, vec3(0.50, 0.31, 0.18), linea(z, 4.0, 1.0) * 0.34 * seca); m = mix(m, vec3(0.42, 0.24, 0.13), linea(z, 20.0, 1.7) * 0.6 * seca);
    m *= 0.95 + 0.07 * r2.r;
    s = mix(s, m, uMapa);
  }
  // herramienta
  if (uPincel.z > 0.0) { float d = distance(vP.xz, uPincel.xy) - uPincel.z, a = fwidth(d) * 1.6; s = mix(s, vec3(1.0, 0.95, 0.82), (1.0 - smoothstep(0.0, a, abs(d))) * 0.9 + (1.0 - smoothstep(-uPincel.z, 0.0, d)) * 0.13); }
  if (uTrazo.x >= 0.0) { vec2 a = uTrazo.xy, b = uTrazo.zw, e = b - a; float h = clamp(dot(vP.xz - a, e) / max(dot(e, e), 0.01), 0.0, 1.0); float d = distance(vP.xz, a + e * h); s = mix(s, vec3(1.0, 0.95, 0.82), (1.0 - smoothstep(1.0, 1.25, d)) * 0.75); }
  o = vec4(s, desenfoque(p));
}`;

/** Paredes: los cuatro cortes del bloque y los dos del trozo de tarta. */
export const paredV = `${CAB}${ALTURA}${TARTA}
layout(location = 0) in vec2 aT; uniform mat4 uVP; uniform vec4 uTramo; uniform vec3 uCara; uniform float uFondo; uniform int uAgua; uniform sampler2D tW2;
out vec3 vP; out vec3 vN; out float vTope; out float vCal;
void main() {
  vec2 p = mix(uTramo.xy, uTramo.zw, aT.x); float z = altura3(p).x; float d = textureLod(tW2, clamp(p / N, 0.002, 0.998), 0.0).x;
  float y = uAgua == 1 ? mix(z, z + max(d, 0.0), aT.y) : mix(uFondo, z, aT.y);
  vec3 q = vec3(p.x, y, p.y); vP = q; vN = uCara; vTope = z; vCal = d;
  q += uCara * (uAgua == 1 ? 0.03 : 0.0); if (uParte == 1) q = mueve(q); gl_Position = uVP * vec4(q, 1.0);
}`;

export const paredF = (d) => `${CAB}#define PCF ${d.pcf}
${RUIDO}${TARTA}${LUZ}${MATERIA}
uniform sampler2D tT, tO, tW2; uniform int uAgua; uniform float uFondo; in vec3 vP; in vec3 vN; in float vTope; in float vCal; out vec4 o;
void main() {
  if (uParte != 0) { vec2 q = vP.xz - vN.xz * 0.05; if (enPorcion(q) != (uParte == 1)) discard; }
  vec3 p = vP, nn = vN; if (uParte == 1) { p = mueve(p); nn = gira(vN); }
  vec2 uv = clamp(vP.xz / N, 0.002, 0.998);
  if (uAgua == 1) {
    if (vCal < 0.03) discard;
    float mu = texture(tT, uv).a; float pr = clamp((vTope + vCal - vP.y) / 5.0, 0.0, 1.0);
    vec3 c = mix(mix(vec3(0.16, 0.42, 0.44), vec3(0.03, 0.14, 0.19), pr), vec3(0.42, 0.3, 0.17), clamp(mu, 0.0, 0.85));
    vec3 l = c * (0.75 + 1.5 * max(dot(nn, uSol), 0.0) * sombra(p, nn)); l += smoothstep(0.12, 0.0, vTope + vCal - vP.y) * 0.25;
    o = vec4(mix(tono(l), vec3(0.45, 0.62, 0.7), uMapa * 0.7), desenfoque(p)); return;
  }
  vec4 oo = texture(tO, uv); float L = texture(tT, uv).r, d = vTope - vP.y;
  vec2 pl = vec2(dot(vP.xz, vec2(-vN.z, vN.x)), vP.y);
  vec4 rk = roca(vP, oo.r, oo.g); vec4 g = ruido(pl * 0.043), g2 = clamp((grano(pl * 1.3) - 0.5) * 1.5 + 0.5, 0.0, 1.0);
  // Entre capa y capa, una línea fina; dentro, el grano que toque
  vec3 c = rk.rgb * (0.86 + 0.24 * g.r) * (0.93 + 0.14 * g2.b);
  float cha = smoothstep(0.62, 0.7, ruido(pl * vec2(0.05, 0.16)).b) * (1.0 - rk.a); c = mix(c, c * 1.22, cha * 0.6);
  float soil = 1.0 - smoothstep(L - 0.15, L + 0.15, d + (g.g - 0.5) * 0.5);
  vec3 ti = vec3(0.24, 0.165, 0.1) * (0.8 + 0.5 * g2.r); ti = mix(ti, vec3(0.62, 0.55, 0.45), smoothstep(0.72, 0.78, g2.g) * 0.7);
  c = mix(c, ti, soil);
  c = mix(c, vec3(0.13, 0.17, 0.06), (1.0 - smoothstep(0.1, 0.35, d)) * smoothstep(0.2, 0.6, texture(tT, uv).g));
  c *= mix(0.72, 1.0, smoothstep(uFondo, uFondo + 14.0, vP.y));
  vec3 n = normalize(nn + vec3((g2.x - 0.5) * 0.1, (g.y - 0.5) * 0.1, (g2.z - 0.5) * 0.1));
  vec3 l = ilumina(c, n, sombra(p, nn), 0.85 * smoothstep(uFondo - 6.0, uFondo + 16.0, vP.y) + 0.12);
  o = vec4(tono(l), desenfoque(p));
}`;

// ---------- El agua ----------

export const aguaV = `${CAB}${ALTURA}${TARTA}
layout(location = 0) in vec2 aUV; uniform mat4 uVP; uniform sampler2D tW2; out vec3 vP; out vec2 vUV;
void main() { vec2 p = aUV * N; float d = textureLod(tW2, aUV, 0.0).x; vec3 q = vec3(p.x, altura3(p).x + max(d, -3.0), p.y); vP = q; vUV = aUV; if (uParte == 1) q = mueve(q); gl_Position = uVP * vec4(q, 1.0); }`;

export const aguaF = (d) => `${CAB}#define PCF ${d.pcf}
${RUIDO}${TARTA}${LUZ}
uniform sampler2D tW2, tV2, tT; uniform float uTiempo, uLluvia; in vec3 vP; in vec2 vUV; out vec4 o;
vec3 onda(vec2 p, vec2 v) {   // dos fases que se relevan, para que el dibujo corra con la corriente sin estirarse
  float a = fract(uTiempo * 0.45), b = fract(uTiempo * 0.45 + 0.5), k = abs(a * 2.0 - 1.0);
  vec4 x = ruido((p - v * a * 1.5) * 0.11) + ruido((p - v * a * 1.5) * 0.31 + 0.4) * 0.6, y = ruido((p - v * b * 1.5) * 0.11 + 0.37) + ruido((p - v * b * 1.5) * 0.31 + 0.8) * 0.6;
  vec4 m = mix(x, y, k); return vec3(m.xy - 0.8, m.z / 1.6);
}
float burbuja(vec2 p, vec2 v) {
  float a = fract(uTiempo * 0.45), b = fract(uTiempo * 0.45 + 0.5), k = abs(a * 2.0 - 1.0); vec2 e = v / (length(v) + 0.2), n = vec2(-e.y, e.x);
  vec2 q = p - v * a * 1.5, r = p - v * b * 1.5; vec2 s = vec2(0.13, 0.42);   // hilachas estiradas con la corriente
  float x = ruido(vec2(dot(q, e), dot(q, n)) * s * 0.55).g * 0.6 + ruido(q * 0.23).b * 0.4, y = ruido(vec2(dot(r, e), dot(r, n)) * s * 0.55 + 0.37).g * 0.6 + ruido(r * 0.23 + 0.6).b * 0.4;
  return mix(x, y, k);
}
void main() {
  if (uParte != 0 && enPorcion(vP.xz) != (uParte == 1)) discard;
  vec4 w = texture(tW2, vUV); float cal = w.x; if (cal < 0.012) discard;
  vec4 ve = texture(tV2, vUV); vec2 v = ve.xy; float vel = length(v), mu = clamp(texture(tT, vUV).a, 0.0, 1.0);
  vec3 p = vP; if (uParte == 1) p = mueve(p);
  vec3 on = onda(vP.xz, v);
  vec2 cal2 = (ruido(vP.xz * 0.05 + uTiempo * vec2(0.012, 0.008)).xy + ruido(vP.xz * 0.13 - uTiempo * vec2(0.01, 0.016)).zw - 1.0) * 0.07 + (ruido(vP.xz * 0.41 + uTiempo * vec2(-0.03, 0.022)).yz - 0.5) * 0.09;
  float rz = 0.08 + 0.26 * smoothstep(0.3, 3.0, vel) + 0.25 * uLluvia; rz *= smoothstep(0.0, 0.25, cal);
  vec3 n = normalize(vec3(-w.y + on.x * rz + cal2.x, 1.0, -w.z + on.y * rz + cal2.y));
  vec3 vi = normalize(uOjo - p); float nv = max(dot(n, vi), 0.0);
  float F = 0.025 + 0.975 * pow(1.0 - nv, 5.0);
  float cam = cal / max(0.35, vi.y);
  float turb = 0.9 + mu * 5.0;
  float T = exp(-cam * turb);
  vec3 hondo = mix(vec3(0.052, 0.142, 0.118), vec3(0.008, 0.05, 0.064), smoothstep(0.2, 5.0, cal));
  hondo = mix(hondo, vec3(0.27, 0.17, 0.085), clamp(mu * 1.15, 0.0, 0.92));
  float sh = sombra(p, vec3(0.0, 1.0, 0.0));
  vec3 luz = SOL * (0.35 + 1.55 * sh) * max(uSol.y, 0.2) * (1.0 - 0.55 * uTormenta) + vec3(0.36, 0.42, 0.5) * 0.62;
  vec3 cuerpo = hondo * luz * 1.5;
  vec3 rf = reflect(-vi, n); float al = clamp(rf.y, 0.0, 1.0);
  vec3 cielo = mix(vec3(0.95, 0.74, 0.5), vec3(0.36, 0.47, 0.6), pow(al, 0.55)) * (1.0 - 0.5 * uTormenta) + uFlash * 0.6;
  float br = pow(max(dot(n, normalize(vi + uSol)), 0.0), 340.0) * sh * (1.0 - uTormenta);
  // Espuma: donde corre, donde cae y donde roza la orilla
  float ori = (1.0 - smoothstep(0.02, 0.16, cal)) * smoothstep(0.5, 2.0, vel);
  float fz = clamp(w.w * 0.8 + ori * 0.6, 0.0, 1.0), bu = burbuja(vP.xz, v);
  float fo = smoothstep(0.86 - fz * 0.5, 1.02 - fz * 0.34, bu + 0.12) * min(1.0, fz * 2.2) * (0.55 + 0.45 * ruido(vP.xz * 0.31 - v * 0.02).a);
  vec3 esp = mix(vec3(0.93, 0.95, 0.94), vec3(0.74, 0.62, 0.46), mu * 0.8) * luz * 0.95;
  float a = clamp(1.0 - T, 0.0, 0.985);
  vec3 c = cuerpo * a; float A = a;
  c = mix(c, cielo, F * 0.85); A = mix(A, 1.0, F * 0.85);
  c = mix(c, esp, fo); A = max(A, fo * 0.95);
  c += SOL * br * 3.0;
  float bor = smoothstep(0.012, 0.075, cal); 
  vec3 s = tono(c / max(A, 0.02));
  if (uMapa > 0.001) { vec3 m = mix(vec3(0.63, 0.77, 0.82), vec3(0.42, 0.61, 0.70), smoothstep(0.2, 6.0, cal)); m = mix(vec3(0.24, 0.43, 0.54), m, smoothstep(0.02, 0.2, cal)); s = mix(s, m, uMapa); A = mix(A, 0.96, uMapa); }
  A *= bor; o = vec4(s, A);
}`;

// ---------- Cosas ----------

/** Objetos repetidos: árboles, casas, puentes, piedras. aI = x,y,z,giro; aE = escala xyz, tono. */
export const cosaV = `${CAB}${TARTA}
layout(location = 0) in vec3 aP; layout(location = 1) in vec4 aN; layout(location = 2) in vec4 aI; layout(location = 3) in vec4 aE;
uniform mat4 uVP; out vec3 vP; out vec3 vN; out vec3 vL; flat out float vTono; flat out float vMat;
void main() {
  float c = cos(aI.w), s = sin(aI.w); vec3 q = aP * aE.xyz; q = vec3(q.x * c - q.z * s, q.y, q.x * s + q.z * c) + aI.xyz;
  vec3 n = aN.xyz / max(aE.xyz, vec3(0.001)); n = vec3(n.x * c - n.z * s, n.y, n.x * s + n.z * c);
  if (uSepara > 0.0 && enPorcion(aI.xz)) { q = mueve(q); n = gira(n); }
  vP = q; vN = normalize(n); vL = aP; vTono = aE.w; vMat = aN.w; gl_Position = uVP * vec4(q, 1.0);
}`;
export const cosaF = (d) => `${CAB}#define PCF ${d.pcf}
${RUIDO}${LUZ}
in vec3 vP; in vec3 vN; in vec3 vL; flat in float vTono; flat in float vMat; out vec4 o;
void main() {
  vec3 c; float ao = 1.0; int m = int(vMat + 0.5); vec3 n = normalize(vN);
  if (m == 0) { c = mix(vec3(0.05, 0.088, 0.024), vec3(0.15, 0.165, 0.042), vTono); if (vTono > 0.965) c = vec3(0.3, 0.15, 0.035); ao = 0.35 + 0.65 * clamp(vL.y, 0.0, 1.0); c *= 0.75 + 0.5 * ruido(vP.xz * 0.4 + vP.y * 0.3).r; }
  else if (m == 1) { c = mix(vec3(0.022, 0.052, 0.03), vec3(0.055, 0.09, 0.042), vTono); ao = 0.4 + 0.6 * clamp(vL.y, 0.0, 1.0); }
  else if (m == 2) { c = vec3(0.2, 0.13, 0.08); }
  else if (m == 3) { c = mix(vec3(0.78, 0.7, 0.58), vec3(0.88, 0.84, 0.76), vTono); float v = step(0.36, fract(vL.x * 2.0 + 0.5 * 0.36 + 0.32)) ; c *= 0.9 + 0.1 * v; ao = 0.6 + 0.4 * clamp(vL.y * 2.0, 0.0, 1.0); }
  else if (m == 4) { c = mix(vec3(0.5, 0.2, 0.11), vec3(0.62, 0.3, 0.17), vTono); c *= 0.88 + 0.12 * sin(vL.x * 40.0); }
  else if (m == 5) { c = vec3(0.36, 0.305, 0.235) * (0.7 + 0.6 * ruido(vP.xz * 0.3 + vP.y * 0.4).g); }
  else if (m == 6) { c = vec3(0.6, 0.585, 0.55) * (0.85 + 0.25 * ruido(vec2(vP.x + vP.z, vP.y) * 0.12).r); c *= 0.94 + 0.06 * step(0.12, fract(vP.y * 0.7)); }
  else c = vec3(0.13, 0.1, 0.09);
  vec3 s = tono(ilumina(c, n, sombra(vP, n), ao));
  if (uMapa > 0.001) { vec3 q = m <= 2 ? vec3(0.42, 0.54, 0.34) : m == 6 ? vec3(0.35, 0.3, 0.28) : vec3(0.5, 0.18, 0.12); s = mix(s, q, uMapa * 0.85); }
  o = vec4(s, desenfoque(vP));
}`;

/** Peana y mesa. */
export const mesaV = `${CAB}
layout(location = 0) in vec3 aP; layout(location = 1) in vec4 aN; uniform mat4 uVP; out vec3 vP; out vec3 vN; flat out float vM;
void main() { vP = aP; vN = aN.xyz; vM = aN.w; gl_Position = uVP * vec4(aP, 1.0); }`;
export const mesaF = (d) => `${CAB}#define PCF ${d.pcf}
${RUIDO}${LUZ}
uniform sampler2D tPlaca; uniform vec4 uPlaca; in vec3 vP; in vec3 vN; flat in float vM; out vec4 o;
void main() {
  vec3 c; vec3 n = normalize(vN); float ao = 1.0, br = 0.0; vec3 v = normalize(uOjo - vP);
  vec2 q = vP.xz - 128.0; float lejos = length(q);
  if (vM < 0.5) {            // mesa de roble
    float tabla = floor(vP.z / 74.0 + 0.37); vec2 g = vec2(vP.x * 0.0016 + tabla * 0.37, vP.z * 0.021 + tabla * 0.61);
    float on = ruido(g + (ruido(vP.xz * 0.0021).xy - 0.5) * 0.07).r, fi = ruido(vec2(vP.x * 0.004, vP.z * 0.16)).g;
    c = mix(vec3(0.21, 0.115, 0.058), vec3(0.36, 0.21, 0.11), on) * (0.78 + 0.4 * fi);
    float j = abs(fract(vP.z / 74.0 + 0.37) - 0.5); c *= 1.0 - 0.55 * smoothstep(0.4935, 0.4975, j);
    float dq = max(abs(q.x), abs(q.y)) - 137.0; ao = 0.35 + 0.65 * smoothstep(0.0, 46.0, dq); br = 0.35;
    n = normalize(n + vec3(on - 0.5, 0.0, fi - 0.5) * 0.05);
  } else {                   // peana de nogal
    float along = abs(n.x) > 0.5 ? vP.z : vP.x; float on = ruido(vec2(along * 0.004, vP.y * 0.05 + (abs(n.y) > 0.5 ? vP.z * 0.03 : 0.0))).r;
    c = mix(vec3(0.075, 0.042, 0.026), vec3(0.16, 0.088, 0.05), on); br = 0.5; ao = 0.55 + 0.45 * smoothstep(-24.0, -13.0, vP.y);
    if (vM > 1.5) { vec2 t = (vec2(vP.x, vP.y) - uPlaca.xy) / uPlaca.zw + 0.5; vec4 pl = texture(tPlaca, vec2(t.x, 1.0 - t.y)); c = mix(vec3(0.62, 0.43, 0.17) * (0.85 + 0.3 * ruido(vec2(vP.x * 0.003, vP.y * 0.4)).g), vec3(0.05, 0.03, 0.02), pl.a); br = 1.4; }
  }
  float sh = sombra(vP, n);
  vec3 l = ilumina(c, n, sh, ao); 
  l += SOL * pow(max(dot(n, normalize(v + uSol)), 0.0), 38.0) * br * sh * 0.32 * (1.0 - 0.6 * uTormenta);
  l *= vM < 0.5 ? 1.0 - 0.9 * smoothstep(190.0, 820.0, length(q - vec2(-70.0, -40.0))) : 1.0;
  l += vec3(0.022, 0.015, 0.011) * smoothstep(300.0, 900.0, lejos);
  o = vec4(tono(l), desenfoque(vP));
}`;

export const sombraTF = `${CAB}${TARTA} in vec3 vP; void main() { if (uParte != 0 && enPorcion(vP.xz) != (uParte == 1)) discard; }`;
export const sombraF = `${CAB} void main() {}`;

export const lluviaV = `${CAB}
layout(location = 0) in vec2 aT; uniform mat4 uVP; uniform vec3 uDer, uOjo; uniform float uTiempo, uCuanta; uniform sampler2D tR; out float vA;
void main() {
  float i = float(gl_InstanceID); vec4 r = texelFetch(tR, ivec2(int(i) & 255, int(i) >> 8), 0); vec4 s = texelFetch(tR, ivec2(int(i) & 255, (int(i) >> 8) + 77), 0);
  float y = fract(r.b + s.r - uTiempo * (1.5 + 0.4 * r.a)); vec3 p = vec3(fract(r.r + s.g) * 256.0, y * 135.0, fract(r.g + s.b) * 256.0);
  p += vec3(0.7, 5.5, 0.35) * aT.y + uDer * (aT.x - 0.5) * (0.1 + 0.0011 * distance(p, uOjo)); vA = (0.42 + 0.3 * r.a) * uCuanta * smoothstep(0.0, 0.05, y) * aT.y;
  gl_Position = uVP * vec4(p, 1.0);
}`;
export const lluviaF = `${CAB} in float vA; out vec4 o; void main() { o = vec4(vec3(0.82, 0.87, 0.92), vA); }`;

/** Final: desenfoque de maqueta, viñeta y un punto de grano. El alfa trae la distancia al plano de foco. */
export const final = (d) => `${CAB}
uniform sampler2D tS; uniform vec2 uPx; uniform float uTiempo, uFuerza; in vec2 uv; out vec4 o;
void main() {
  vec4 c = texture(tS, uv);
  float co = max(0.0, abs(c.a - 0.5) * 2.0 - 0.14) / 0.86;
  ${d.dof ? `float R = uFuerza; vec3 s = c.rgb; float w = 1.0; float a = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2831853;
  for (int i = 0; i < ${d.dof}; i++) { float r = sqrt((float(i) + 0.5) / ${d.dof}.0), t = a + float(i) * 2.399963; vec4 q = texture(tS, uv + vec2(cos(t), sin(t)) * r * R * uPx); float cq = max(0.0, abs(q.a - 0.5) * 2.0 - 0.14) / 0.86; float k = smoothstep(r - 0.12, r + 0.12, q.a > c.a ? min(cq, co) : cq); s += q.rgb * k; w += k; }
  c.rgb = s / w;` : ''}
  vec2 e = uv - 0.5; float vi = dot(e, e); c.rgb *= 1.0 - 0.45 * smoothstep(0.18, 0.62, vi);
  c.rgb = mix(c.rgb, c.rgb * c.rgb * (3.0 - 2.0 * c.rgb), 0.22);
  c.rgb += (fract(52.9829189 * fract(dot(gl_FragCoord.xy + uTiempo * 7.0, vec2(0.06711056, 0.00583715)))) - 0.5) * 0.014;
  o = vec4(c.rgb, 1.0);
}`;
