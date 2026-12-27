// Trozos de GLSL compartidos. Reglas heredadas de oleaje: sólo literales float en los constructores y nada de hashes con sin().

export const RUIDO = `
float hash1(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec2 hash2(vec2 p){ vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
// ruido que se repite cada per celdas
float vn(vec2 p, vec2 per){ vec2 i = floor(p), f = fract(p); f = f*f*f*(f*(f*6.0 - 15.0) + 10.0); vec2 a = mod(i, per), b = mod(i + 1.0, per);
  return mix(mix(hash1(a), hash1(vec2(b.x, a.y)), f.x), mix(hash1(vec2(a.x, b.y)), hash1(b), f.x), f.y); }
float fbmT(vec2 p, vec2 per){ float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * vn(p + float(i) * 17.0, per); p *= 2.0; per *= 2.0; a *= 0.5; } return s / 0.96875; }
// distancia a la celda más cercana (x) y al borde entre celdas (y)
vec2 celdas(vec2 p, vec2 per){ vec2 i = floor(p), f = fract(p); float d1 = 8.0, d2 = 8.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 c = vec2(float(x), float(y)); vec2 o = c + hash2(mod(i + c, per) + 5.0) * 0.86 + 0.07 - f; float d = dot(o, o); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; }
  return vec2(sqrt(d1), sqrt(d2) - sqrt(d1)); }
`;

export const CIELO = `
uniform vec3 uHorizonte, uClaro, uCenit; uniform vec2 uOcaso, uHaz; uniform vec4 uRayo; uniform float uDestello, uBruma, uT, uExpo; uniform sampler2D tRuido;
float destello(vec2 d){ float k = max(dot(d, uRayo.xy), 0.0); k *= k; return uDestello * (0.45 + 1.5 * k * k); } // más claro hacia donde cae el rayo
vec3 horizonte(vec2 d){ float g = 0.5 + 0.5 * dot(d, uOcaso); return mix(uHorizonte, uClaro, g * g * g); }
vec3 bruma(vec2 d){ return horizonte(d) * (1.0 + destello(d)); }
vec3 cieloLiso(vec3 d){ vec2 h = normalize(d.xz + 1e-4); return mix(horizonte(h), uCenit, 1.0 - exp(-max(d.y, 0.0) * 3.0)) * (1.0 + destello(h)); }
float niebla(float d){ float x = d * uBruma; return 1.0 - exp(-x * sqrt(x + 0.05)); }
`;

// Tono, gamma y un punto de grano: sin él, los degradados oscuros hacen bandas en la pantalla de las gafas
export const SALIDA = `
vec3 salida(vec3 c){ c = 1.0 - exp(-max(c, 0.0) * uExpo); c = pow(c, vec3(0.4545)); vec3 g = fract(vec3(gl_FragCoord.xyx) * 0.1031); g += dot(g, g.yzx + 33.33); return c + (fract((g.x + g.y) * g.z) - 0.5) / 170.0; }
`;
