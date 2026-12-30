// Los trozos de sombreador que comparten el cuarto, el espejo, el aire, el pelo y la lluvia.
export const REGLA = /* glsl */`
#define L 3
uniform vec4 uLuz[L];      // dónde está cada bombilla y cuántos metros de camino lleva su luz (≤ 0: aún apagada)
uniform vec3 uTinte[L];
uniform vec3 uOjo, uOjoV;  // el ojo y, en el espejo, el ojo al otro lado del cristal. Fuera del espejo son el mismo
// La única regla del tiempo: a cada cosa se le descuenta lo que tarda en llegarte en línea recta.
// Mirada de frente no queda nada; mirada por el espejo queda el rodeo.
float rodeo(vec3 p) { return distance(p, uOjoV) - distance(p, uOjo); }
`;
export const SOMBRA = /* glsl */`
uniform sampler2DShadow uSombra; uniform vec4 uHueco[L]; uniform float uTam[L];
const float CA = 1.06, ZN = .035, ZF = 15.;
// Seis caras alrededor de la bombilla, en una sola textura
vec4 cara(vec3 v, out vec2 c) { vec3 a = abs(v); vec2 q; float m;
  if (a.x >= a.y && a.x >= a.z) { m = a.x; q = vec2(v.x > 0. ? -v.z : v.z, v.y); c = vec2(v.x > 0. ? 0. : 1., 0.); }
  else if (a.y >= a.z) { m = a.y; q = vec2(v.x, v.y > 0. ? -v.z : v.z); c = vec2(v.y > 0. ? 2. : 0., v.y > 0. ? 0. : 1.); }
  else { m = a.z; q = vec2(v.z > 0. ? v.x : -v.x, v.y); c = vec2(v.z > 0. ? 1. : 2., 1.); }
  return vec4(q / m / CA * .5 + .5, m, 0.); }
float hondo(float m) { return ((ZF + ZN) / (ZF - ZN) - 2. * ZF * ZN / ((ZF - ZN) * m)) * .5 + .5; }
float toca(int i, vec3 v) { vec2 c; vec4 q = cara(v, c); return textureLod(uSombra, vec3(uHueco[i].xy + (c + clamp(q.xy, .002, .998)) * uHueco[i].zw, hondo(q.z - .004 - .004 * q.z)), 0.); }
float ruidoPx(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
float sombra(int i, vec3 v, int n, float giro) { float d = length(v), r = uTam[i] * (.35 + .22 * d); vec3 w = v / d, a = normalize(abs(w.y) < .9 ? cross(w, vec3(0, 1, 0)) : cross(w, vec3(1, 0, 0))), b = cross(w, a); float s = 0.;
  for (int k = 0; k < n; k++) { float q = sqrt((float(k) + .5) / float(n)) * r, f = float(k) * 2.399963 + giro * 6.2831853; s += toca(i, v + (a * cos(f) + b * sin(f)) * q); } return s / float(n); }
`;
export const REBOTE = /* glsl */`
uniform highp sampler2DArray uReb;
vec3 rebote(int i, int p, float s) { float b = s / .25 - .5; if (b <= 0.) return vec3(0); b = min(b, 46.99); int k = int(b); ivec2 q = ivec2((p % 42) * 48 + k, p / 42); return mix(texelFetch(uReb, ivec3(q, i), 0).rgb, texelFetch(uReb, ivec3(q + ivec2(1, 0), i), 0).rgb, fract(b)); }
#ifndef ESPEJO
uniform sampler2D uYa; vec3 ya(int p) { return texelFetch(uYa, ivec2(p % 128, p / 128), 0).rgb; }
#endif
vec3 recoge(ivec3 q, vec3 w, vec3 p) {
#ifdef ESPEJO
  vec3 c = vec3(0); float r = rodeo(p); for (int i = 0; i < L; i++) { float s = uLuz[i].w - r; if (s > .3) c += uTinte[i] * (rebote(i, q.x, s) * w.x + rebote(i, q.y, s) * w.y + rebote(i, q.z, s) * w.z); } return c;
#else
  return ya(q.x) * w.x + ya(q.y) * w.y + ya(q.z) * w.z;
#endif
}
`;
// La burbuja en el aire: el polvo del cuarto brilla justo cuando la luz le pasa por encima, y se queda un poco encendido después
export const AIRE = /* glsl */`
uniform float uBruma, uCascara; uniform sampler2D uRuido; uniform float uSiglo;
float frente(int i, vec3 o, vec3 rd, float t) { vec3 p = o + rd * t; return uLuz[i].w - distance(p, uLuz[i].xyz) - (t - distance(p, uOjo)); }
vec3 cascara(int i, vec3 o, vec3 rd, float t, float cosa) { vec3 p = o + rd * t, v = p - uLuz[i].xyz; float d = length(v); if (d < .03) return vec3(0); vec3 n = v / d;
  float fino = .035 / max(cosa, .05 + .02 / (d + .1)), pol = texture(uRuido, n.xy * .9 + n.z * .37 + uSiglo * .01).r * texture(uRuido, n.zy * 2.3 - n.x * .6).b * 3.2; pol = .62 + min(pol * pol, 2.) * .42;
  float s = toca(i, v * .995); return mix(uTinte[i], vec3(1., .93, .82) * uTinte[i].r, .3) * fino * pol * s / (.35 + d * d * .55) * (p.x < -2.3 ? 7. : 1.); }
vec3 aire(vec3 o, vec3 rd, float t0, float t1, bool espejo, float azar, int pasos) { vec3 c = vec3(0);
  for (int i = 0; i < L; i++) { float R = uLuz[i].w; if (R <= 0.) continue; vec3 q = o - uLuz[i].xyz;
    if (!espejo) { float b = dot(q, rd), k = b * b - dot(q, q) + R * R; if (k > 0.) { k = sqrt(k); float cosa = k / R; if (-b - k > t0 && -b - k < t1) c += uCascara * cascara(i, o, rd, -b - k, cosa); if (-b + k > t0 && -b + k < t1) c += uCascara * cascara(i, o, rd, -b + k, cosa); } }
    else { const int N = 18; float h = (t1 - t0) / float(N), a = frente(i, o, rd, t0 + .001); for (int n = 1; n <= N; n++) { float x = t0 + h * float(n), e = frente(i, o, rd, x); if (a * e < 0.) { float t = x - h + h * a / (a - e); c += uCascara * cascara(i, o, rd, t, min(1., abs(e - a) / h)); } a = e; } }
    // el aire ya encendido
    if (pasos > 0 && uBruma > 0.) { float b = -dot(q, rd), h2 = max(1e-4, dot(q, q) - b * b), h = sqrt(h2), a0 = atan((t0 - b) / h), a1 = atan((min(t1, 12.) - b) / h), s = 0.; for (int n = 0; n < pasos; n++) { float t = b + h * tan(mix(a0, a1, (float(n) + azar) / float(pasos))); vec3 p = o + rd * t; float f = R - distance(p, uLuz[i].xyz) - (espejo ? t - distance(p, uOjo) : 0.); if (f > 0.) s += toca(i, p - uLuz[i].xyz) * smoothstep(0., .05, f); } c += uTinte[i] * uBruma * s / float(pasos) * (a1 - a0) / h * smoothstep(.03, .3, h); } }
  return c; }
`;
export const PANTALLA = /* glsl */`out vec2 vUv; void main() { vUv = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.; gl_Position = vec4(vUv * 2. - 1., 0., 1.); }`;
