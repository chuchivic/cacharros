// Dibuja el cuarto en un instante. No sabe de película ni de dedos: recibe dónde está el ojo y cuánto camino lleva cada luz.
import * as T from 'three';
import { REGLA, SOMBRA, REBOTE, AIRE, PANTALLA } from './glsl.js';
const V3 = (a) => new T.Vector3(...a);
export const LUCES = 3;

const CUARTO_V = /* glsl */`
in vec3 pos, nor, col, noche, rec, peso; in float mat, ao; uniform vec3 uLo, uEs;
${REGLA}${REBOTE}
out vec3 vP, vN, vC, vNoche, vReb; out vec2 vUv; out float vAo; flat out int vMat;
void main() { vec3 p = pos * uEs + uLo; vP = p; vN = nor; vC = pow(col, vec3(2.2)); vNoche = noche * noche; vAo = ao * 1.275; vUv = uv; vMat = int(mat + .5);
  vReb = recoge(ivec3(rec + .5), peso, p);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`;

const CUARTO_F = /* glsl */`
precision highp float; precision highp int;
${REGLA}${SOMBRA}
uniform float uPenumbra, uGris, uNoche, uReboteK, uBorde, uAncho; uniform int uTomas; uniform sampler2D uRuido, uSuelo, uAtlas; uniform sampler2DShadow uFarolaS; uniform mat4 uFarolaM; uniform vec3 uFarola, uFarolaC; uniform vec4 uEspejoR; uniform float uEspejoZ;
in vec3 vP, vN, vC, vNoche, vReb; in vec2 vUv; in float vAo; flat in int vMat; out vec4 sale;
// Qué es cada cosa: color, relieve y cuánto brilla
void materia(vec3 p, vec3 n, inout vec3 c, out float alt, out float bri, out float pul) { alt = 0.; bri = .04; pul = 24.; vec3 a = abs(n); vec2 q = a.y > .6 ? p.xz : a.x > a.z ? p.zy : p.xy; vec4 r = texture(uRuido, q * 1.3), f = texture(uRuido, q * 7.1);
  if (vMat == 1) { vec4 b = texture(uSuelo, p.xz / .8); c = b.rgb * (.86 + .22 * f.r) * (.9 + .16 * r.b); alt = b.a * .0012; bri = .1 * b.a; pul = 70.; }
  else if (vMat == 2) c = texture(uAtlas, vUv).rgb * (.95 + .08 * f.r);
  else if (vMat == 3) { vec2 w = a.y > .6 ? p.xz * vec2(1., 6.) : a.x > a.z ? p.yz * vec2(6., 1.).yx : p.xy * vec2(1., 7.); float v = texture(uRuido, w * .55).r, g = texture(uRuido, w * vec2(1.3, 5.)).b; c *= .62 + .5 * v + .3 * (g - .5); alt = g * .0006; bri = .07; pul = 40.; }
  else if (vMat == 4) { alt = (r.r * .5 + f.r * .35 + f.g * .06) * .0024; c *= .93 + .13 * r.b; if (p.y < .98) { bri = .06; pul = 30.; } }
  else if (vMat == 5) { float w = sin(q.x * 1500.) * sin(q.y * 1500.); c *= .93 + .1 * r.b; alt = f.b * .0008; }
  else if (vMat == 6) { bri = .16; pul = 160.; }
  else if (vMat == 7) { bri = .05; pul = 14.; c *= .96 + .08 * f.r; }
  else if (vMat == 9) { c *= .55 + .6 * r.r; alt = f.r * .002; bri = .6; pul = 90.; }
  else if (vMat == 10) { float g = texture(uRuido, q * .13).r; alt = f.r * .003; c *= .78 + .22 * g + .1 * f.r; c *= mix(.6, 1., smoothstep(-1.5, -.4, p.y)); }
  else if (vMat == 11) { alt = f.r * .0025 + f.g * .0008; c *= .84 + .3 * f.r; }
  else if (vMat == 12) { bri = .5; pul = 60.; c *= .7 + .4 * r.r; }
  else if (vMat == 13) { bri = vP.x < -2.05 ? .16 : .5; pul = 420.; }
  else if (vMat == 14) { vec2 h = vUv * vec2(1.6, 1.2) / .07; vec2 w = fwidth(h) * .75 + .001, k = abs(fract(h) - .5) * 2.; k = smoothstep(.5 - w, .5 + w, k); vec3 bl = vec3(.86, .83, .76); float t = (k.x + k.y) * .5; c = mix(c * 1.1, bl, t); c *= .92 + .12 * f.r; bri = .09; pul = 50.; }
  else if (vMat == 15) { vec2 u = mat2(.752, .659, -.659, .752) * (p.xz - vec2(-1.02, -1.)); vec2 e = abs(u) / vec2(.75, .525); float m = max(e.x, e.y * 1.0); vec2 z = u * vec2(9., 9.); float ro = abs(fract(z.x) - .5) + abs(fract(z.y) - .5); vec3 az = vec3(.035, .07, .15), cr = vec3(.72, .6, .42); c = m > .93 ? az : m > .86 ? cr : m > .74 ? az : mix(c, ro < .28 ? cr : ro < .36 ? az : c, step(m, .74)); c *= .75 + .4 * f.r; alt = f.g * .002 + f.r * .002; }
}
void main() {
#ifdef ESPEJO
  if (vP.z < uEspejoZ) discard;
#endif
  vec3 c = vC, n = normalize(vN); if (!gl_FrontFacing) n = -n; float alt, bri, pul; materia(vP, n, c, alt, bri, pul);
  if (uGris > .5) { c = vec3(.42); bri = .03; } else if (alt != 0.) { vec3 dx = dFdx(vP), dy = dFdy(vP), r1 = cross(dy, n), r2 = cross(n, dx); float det = dot(dx, r1), lej = 1. / (1. + length(dx) * 260.); vec3 g = sign(det) * (dFdx(alt) * r1 + dFdy(alt) * r2); n = normalize(abs(det) * n - g * lej); }
  vec3 o = normalize(uOjoV - vP); 
#ifdef ESPEJO
  o = normalize(vec3(uOjoV.xy, uOjoV.z) - vP);
#endif
  float giro = ruidoPx(gl_FragCoord.xy), rod = rodeo(vP), rin = min(1., vAo); vec3 luz = vNoche * uNoche * vAo * (vP.x > -2.05 ? uPenumbra : 1.), brillo = vec3(0);
  // la farola, que entra por la ventana
  { vec3 l = uFarola - vP; float d = length(l); l /= d; float k = dot(n, l); if (k > 0.) { vec4 q = uFarolaM * vec4(vP + n * .012, 1.); q.xyz = q.xyz / q.w * .5 + .5; bool cabe = vP.x > -2.28 && q.w > 0. && all(lessThan(abs(q.xy - .5), vec2(.5))); if (cabe || vP.x < -2.05) { float s = 0.; if (!cabe) s = 1.6; else for (int j = 0; j < 4; j++) s += textureLod(uFarolaS, vec3(q.xy + (vec2(j & 1, j >> 1) - .5) * .0022 + (giro - .5) * .0012, q.z - .0006), 0.); s *= .25; luz += uFarolaC * k * s * uNoche / (d * d); vec3 h = normalize(l + o); brillo += uFarolaC * uNoche * s * bri * pul * .06 * pow(max(0., dot(n, h)), pul) / (d * d); } } }
  luz += vReb * uReboteK * vAo;
  for (int i = 0; i < L; i++) { float R = uLuz[i].w - rod; if (R <= 0.) continue; vec3 v = vP - uLuz[i].xyz; float d = length(v), f = R - d; if (f > 0.) { vec3 l = -v / d; float k = dot(n, l); if (k > 0.) { float s = sombra(i, v + n * (.005 + .006 * d), uTomas, giro), on = smoothstep(0., .02, f) * s / (d * d + .02), b = uBorde * exp(-f / uAncho); vec3 t = uTinte[i] * on; t += mix(uTinte[i], vec3(uTinte[i].r), .6) * on * b; luz += t * k; vec3 h = normalize(l + o); float fr = bri + (1. - bri) * pow(1. - max(0., dot(o, h)), 5.) * bri * 4.; brillo += t * k * fr * (pul + 8.) * .05 * pow(max(0., dot(n, h)), pul); } }
    // el espejo también alumbra: la bombilla vista a través de él, si el rayo cruza el cristal
    vec3 B = vec3(uLuz[i].xy, 2. * uEspejoZ - uLuz[i].z), w = vP - B; float e = length(w), g = R - e; if (g > 0. && vP.z > uEspejoZ) { vec2 m = B.xy + w.xy * (uEspejoZ - B.z) / w.z; vec2 z = smoothstep(uEspejoR.zw + .012, uEspejoR.zw - .012, abs(m - uEspejoR.xy)); float a = z.x * z.y, k = -dot(n, w) / e; if (a > 0. && k > 0.) { a *= toca(i, vec3(m, uEspejoZ + .03) - uLuz[i].xyz); luz += uTinte[i] * a * k * .8 / (e * e) * smoothstep(0., .04, g) * (1. + uBorde * .5 * exp(-g / uAncho)); } } }
  vec3 r = c * luz + brillo;
#ifdef VIDRIOS
#endif
  sale = vec4(min(r, vec3(400.)), distance(vP, uOjoV)); }`;

const SOMBRA_V = /* glsl */`in vec3 pos; uniform vec3 uLo, uEs, uB; uniform int uCara; const float CA = 1.06, ZN = .035, ZF = 15.;
void main() { vec3 v = pos * uEs + uLo - uB; vec2 q; float m; if (uCara == 0) { m = v.x; q = vec2(-v.z, v.y); } else if (uCara == 1) { m = -v.x; q = vec2(v.z, v.y); } else if (uCara == 2) { m = v.y; q = vec2(v.x, -v.z); } else if (uCara == 3) { m = -v.y; q = vec2(v.x, v.z); } else if (uCara == 4) { m = v.z; q = vec2(v.x, v.y); } else { m = -v.z; q = vec2(-v.x, v.y); }
  gl_Position = vec4(q / CA, (ZF + ZN) / (ZF - ZN) * m - 2. * ZF * ZN / (ZF - ZN), m); }`;
const FAROLA_V = /* glsl */`in vec3 pos; uniform vec3 uLo, uEs; uniform mat4 uFarolaM; void main() { gl_Position = uFarolaM * vec4(pos * uEs + uLo, 1.); }`;
const NADA_F = `precision highp float; out vec4 s; void main() { s = vec4(1.); }`;

const CRISTAL_V = /* glsl */`out vec3 vP; out vec2 vQ; void main() { vP = (modelMatrix * vec4(position, 1.)).xyz; vQ = uv; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }`;
const CRISTAL_F = /* glsl */`precision highp float; precision highp int; ${REGLA}${SOMBRA}${AIRE}
uniform sampler2D uReflejo; uniform vec2 uPx; uniform int uPasos; uniform vec3 uE; in vec3 vP; in vec2 vQ; out vec4 sale;
void main() { vec4 r = texture(uReflejo, gl_FragCoord.xy / uPx); vec3 rd = normalize(vP - uOjo), o = vec3(uE.xy, 2. * vP.z - uE.z), d2 = vec3(rd.xy, -rd.z); float t = distance(vP, uOjo);
  vec3 c = r.rgb + aire(o, d2, t, max(t, r.a), true, ruidoPx(gl_FragCoord.xy), uPasos); vec2 b = abs(vQ - .5) * 2.; float bis = smoothstep(.955, .965, max(b.x, b.y * 1.004));
  sale = vec4(c * mix(vec3(.93, .96, .95), vec3(.72, .8, .8), bis), t); }`;

const AIRE_F = /* glsl */`precision highp float; precision highp int; ${REGLA}${SOMBRA}${AIRE}
uniform sampler2D uEscena; uniform mat4 uRayo; uniform float uNoche; uniform vec3 uFarola, uFarolaC; uniform int uPasos; in vec2 vUv; out vec4 sale;
void main() { vec4 e = texture(uEscena, vUv), q = uRayo * vec4(vUv * 2. - 1., 1., 1.); vec3 rd = normalize(q.xyz / q.w - uOjo); if (e.a > 29.) e.rgb += uNoche * vec3(.035, .06, .12) * (.35 + .9 * exp(-max(0., rd.y) * 3.)) * (.75 + .5 * texture(uRuido, rd.xz / (abs(rd.y) + .3) * .12).r); { vec3 w = uOjo - uFarola + vec3(0, .08, 0); float b = -dot(w, rd), h = sqrt(max(1e-4, dot(w, w) - b * b)), k = (atan((min(e.a, 30.) - b) / h) + atan(b / h)) / h; e.rgb += uFarolaC * uNoche * (k * .0011 + smoothstep(.13, .05, h) * step(b, e.a + .3) * 1.4); } sale = vec4(e.rgb + aire(uOjo, rd, .02, e.a, false, ruidoPx(gl_FragCoord.xy + 17.), uPasos), e.a); }`;

// Los rebotes de este instante, de una vez para todos los puntos de recogida. En el espejo no vale: allí cada cosa va con su propio retraso
const YA_F = /* glsl */`precision highp float; precision highp int; uniform vec4 uLuz[3]; uniform vec3 uTinte[3]; uniform highp sampler2DArray uReb; out vec4 sale; vec3 rebote(int i, int p, float s) { float b = s / .25 - .5; if (b <= 0.) return vec3(0); b = min(b, 46.99); int k = int(b); ivec2 q = ivec2((p % 42) * 48 + k, p / 42); return mix(texelFetch(uReb, ivec3(q, i), 0).rgb, texelFetch(uReb, ivec3(q + ivec2(1, 0), i), 0).rgb, fract(b)); }
void main() { int p = int(gl_FragCoord.y) * 128 + int(gl_FragCoord.x); vec3 c = vec3(0); if (p < textureSize(uReb, 0).y * 42) for (int i = 0; i < 3; i++) if (uLuz[i].w > 0.) c += uTinte[i] * rebote(i, p, uLuz[i].w); sale = vec4(c, 1.); }`;
const BAJA_F = /* glsl */`precision highp float; uniform sampler2D uT; uniform vec2 uP; uniform float uPrimero; in vec2 vUv; out vec4 s; vec3 t(vec2 d) { vec3 c = texture(uT, vUv + d * uP).rgb; return uPrimero > .5 ? c / (1. + max(c.r, max(c.g, c.b)) * .04) : c; }
void main() { vec3 c = t(vec2(0)) * 4.; c += t(vec2(-1, -1)) + t(vec2(1, -1)) + t(vec2(-1, 1)) + t(vec2(1, 1)); s = vec4(c / 8., 1.); }`;
const SUBE_F = /* glsl */`precision highp float; uniform sampler2D uT; uniform vec2 uP; in vec2 vUv; out vec4 s; vec3 t(float x, float y) { return texture(uT, vUv + vec2(x, y) * uP).rgb; }
void main() { s = vec4((t(-2., 0.) + t(2., 0.) + t(0., -2.) + t(0., 2.) + 2. * (t(-1., 1.) + t(1., 1.) + t(-1., -1.) + t(1., -1.))) / 12., 1.); }`;
const FIN_F = /* glsl */`precision highp float; uniform sampler2D uT, uHalo; uniform vec2 uTam2; uniform float uExp, uHaloK, uT0, uVineta, uFoco, uDesenfoque, uGrano, uFundido, uDestello; in vec2 vUv; out vec4 s;
vec3 aces(vec3 c) { c = mat3(.59719, .076, .0284, .35458, .90834, .13383, .04823, .01566, .83777) * c; vec3 a = c * (c + .0245786) - .000090537, b = c * (.983729 * c + .432951) + .238081; return clamp(mat3(1.60475, -.10208, -.00327, -.53108, 1.10813, -.07276, -.07367, -.00605, 1.07602) * (a / b), 0., 1.); }
float azar(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float coc(float d) { return clamp(uDesenfoque * abs(1. / uFoco - 1. / max(d, .05)), 0., 1.); }
void main() { vec2 a = vec2(uTam2.y / uTam2.x, 1.); vec4 e = texture(uT, vUv); vec3 c = e.rgb;
#ifdef FOCO
  if (uDesenfoque > 0.) { float r0 = coc(e.a), g = azar(gl_FragCoord.xy) * 6.283, w = 1.; c = c / (1. + max(c.r, max(c.g, c.b)) * .1); for (int i = 1; i < FOCO; i++) { float q = sqrt(float(i) / float(FOCO)), f = float(i) * 2.399963 + g; vec4 m = texture(uT, vUv + vec2(cos(f), sin(f)) * q * .022 * a); float r = coc(m.a); r = m.a > e.a ? min(r, r0 * 1.5) : r; float k = smoothstep(q - .12, q + .12, r) ; vec3 mc = m.rgb / (1. + max(m.r, max(m.g, m.b)) * .1); c += mc * k; w += k; } c /= w; c = c / max(.05, 1. - max(c.r, max(c.g, c.b)) * .1); }
#endif
  c += texture(uHalo, vUv).rgb * uHaloK; vec2 p = (vUv - .5) * vec2(min(1.25, uTam2.x / uTam2.y), 1.); c *= uExp * (1. + uDestello * 7.) * (1. - uVineta * smoothstep(.12, .95, dot(p, p) * 1.9)); c = aces(c) ; c = 1. - (1. - c) * (1. - uDestello * uDestello * uDestello * .9 * vec3(1., .88, .66)); c *= uFundido;
  c = mix(c * 12.92, 1.055 * pow(max(c, 1e-5), vec3(1. / 2.4)) - .055, step(.0031308, c)); float g = azar(gl_FragCoord.xy + fract(uT0) * 917.) + azar(gl_FragCoord.xy + fract(uT0 * 1.7) * 431. + 7.) - 1.; c += g * uGrano * (1. - .6 * c); s = vec4(c, 1.); }`;

function ruido() { // cuatro ruidos que se repiten sin costura
  const N = 256, d = new Uint8Array(N * N * 4); let s = 3; const az = () => (s = s * 16807 % 2147483647) / 2147483647, capa = f => { const g = Float32Array.from({ length: f * f }, az); return (x, y) => { const u = x / N * f, v = y / N * f, i = u | 0, j = v | 0, a = u - i, b = v - j, p = a * a * (3 - 2 * a), q = b * b * (3 - 2 * b), G = (m, n) => g[(m % f) + (n % f) * f]; return (G(i, j) * (1 - p) + G(i + 1, j) * p) * (1 - q) + (G(i, j + 1) * (1 - p) + G(i + 1, j + 1) * p) * q; }; };
  const A = [8, 16, 32, 64, 128].map(capa), B = [4, 11, 23, 47, 95].map(capa), sum = (C, x, y) => { let t = 0, w = .5, z = 0; for (const f of C) { t += f(x, y) * w; z += w; w *= .55; } return t / z; };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = (y * N + x) * 4; d[i] = Math.max(0, Math.min(255, (sum(A, x, y) - .5) * 440 + 128)); d[i + 1] = az() * 255; d[i + 2] = Math.max(0, Math.min(255, (sum(B, x, y) - .5) * 440 + 128)); d[i + 3] = az() * 255; }
  const t = new T.DataTexture(d, N, N); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t; }

export class Motor {
  constructor(lienzo, D, papeles) { this.D = D; const r = this.r = new T.WebGLRenderer({ canvas: lienzo, antialias: false, alpha: false, depth: false, powerPreference: 'high-performance' }); r.autoClear = false; r.info.autoReset = false; r.outputColorSpace = T.LinearSRGBColorSpace; r.getContext().getExtension('EXT_color_buffer_float'); r.getContext().getExtension('EXT_color_buffer_half_float');
    this.max = r.capabilities.maxTextureSize; const u = this.u = {}, U = (k, v) => u[k] = { value: v };
    const E = D.espejo; U('uLuz', Array.from({ length: LUCES }, () => new T.Vector4(0, 0, 0, -1))); U('uTinte', Array.from({ length: LUCES }, () => new T.Vector3(1, .7, .4))); U('uOjo', new T.Vector3()); U('uOjoV', u.uOjo.value); U('uLo', V3(D.caja.lo)); U('uEs', V3(D.caja.es));
    U('uSombra', null); U('uHueco', Array.from({ length: LUCES }, () => new T.Vector4())); U('uTam', [.02, .02, .02]); U('uReb', null); U('uRuido', ruido()); U('uSuelo', papeles?.suelo); U('uAtlas', papeles?.atlas);
    U('uGris', 0); U('uPenumbra', .85); U('uNoche', 1); U('uReboteK', 1); U('uBorde', 4); U('uAncho', .05); U('uTomas', 8); U('uFarolaS', null); U('uFarolaM', new T.Matrix4()); U('uFarola', V3(D.farola)); U('uFarolaC', new T.Vector3(3.4, 5, 8)); U('uEspejoZ', E.z); U('uEspejoR', new T.Vector4(E.x, E.y, E.w / 2, E.h / 2));
    U('uBruma', .006); U('uCascara', 1); U('uSiglo', 0); U('uPasos', 8); U('uReflejo', null); U('uPx', new T.Vector2()); U('uE', u.uOjo.value); U('uEscena', null); U('uRayo', new T.Matrix4());
    this.luces = Array.from({ length: LUCES }, () => ({ pos: new T.Vector3(), nace: 0, viva: false })); this.fin = { uT: { value: null }, uHalo: { value: null }, uTam2: { value: new T.Vector2() }, uExp: { value: 1 }, uHaloK: { value: .08 }, uT0: { value: 0 }, uVineta: { value: .5 }, uFoco: { value: 2 }, uDesenfoque: { value: 0 }, uGrano: { value: .035 }, uFundido: { value: 1 }, uDestello: { value: 0 } };
    this.quieta = new T.Camera(); this.malla(); this.quad = new T.Mesh(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array(9), 3))); this.quad.frustumCulled = false; this.esq = new T.Scene(); this.esq.add(this.quad);
    const fs = (f, uni, def = {}) => new T.ShaderMaterial({ glslVersion: T.GLSL3, vertexShader: PANTALLA, fragmentShader: f, uniforms: uni, defines: def, depthTest: false, depthWrite: false });
    this.mAire = fs(AIRE_F, u); this.mYa = fs(YA_F, u); this.rtYa = new T.WebGLRenderTarget(128, Math.ceil(D.nr / 128), { type: T.HalfFloatType, format: T.RGBAFormat, minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthBuffer: false }); U('uYa', this.rtYa.texture); this.mBaja = fs(BAJA_F, { uT: { value: null }, uP: { value: new T.Vector2() }, uPrimero: { value: 0 } }); this.mSube = fs(SUBE_F, { uT: { value: null }, uP: { value: new T.Vector2() } }); this.mSube.blending = T.AdditiveBlending; this.mSube.transparent = true; this.mFin = fs(FIN_F, this.fin); this.mFoco = fs(FIN_F, this.fin, { FOCO: 22 });
    this.sombras(1024); this.farola(); }
  mat(v, f, mas = {}) { return new T.ShaderMaterial({ glslVersion: T.GLSL3, vertexShader: v, fragmentShader: f, uniforms: this.u, ...mas }); }
  malla() { const D = this.D, g = this.geo = new T.BufferGeometry(), A = (k, a, n, norm, C) => g.setAttribute(k, new T.BufferAttribute(a, n, norm)); // las tablas ya vienen del fichero en el formato justo
    const t = D.tablas, crudo = k => D[k]; g.setAttribute('pos', new T.BufferAttribute(D.pos16, 3, true)); A('nor', crudo('nor'), 3, true); A('col', crudo('col'), 3, true); A('mat', crudo('mat'), 1, false); A('uv', crudo('uv'), 2, true); A('noche', crudo('noche'), 3, true); A('ao', crudo('ao'), 1, true); A('rec', crudo('rec'), 3, false); A('peso', crudo('peso'), 3, true); g.setIndex(new T.BufferAttribute(D.tri, 1)); g.setAttribute('position', g.attributes.pos);
    this.matCuarto = this.mat(CUARTO_V, CUARTO_F); this.matReflejo = this.mat(CUARTO_V, CUARTO_F, { defines: { ESPEJO: 1 } });
    this.esc = new T.Scene(); this.esc.matrixWorldAutoUpdate = false; this.trozos = D.trozos.map(t => { const q = new T.BufferGeometry(); for (const k in g.attributes) q.setAttribute(k, g.attributes[k]); q.setIndex(g.index); q.setDrawRange(t.de, t.n); const m = new T.Mesh(q, this.matCuarto); m.frustumCulled = false; m.matrixAutoUpdate = false; this.esc.add(m); return { m, nombre: t.nombre, caja: new T.Box3(V3(t.lo), V3(t.hi)) }; }); const E = D.espejo; this.cristal = new T.Mesh(new T.PlaneGeometry(E.w, E.h), this.mat(CRISTAL_V, CRISTAL_F)); this.cristal.position.set(E.x, E.y, E.z); this.cristal.updateMatrixWorld(true); this.esc.add(this.cristal);
    this.otros = []; // cosas que también salen en el espejo: {obj, normal, reflejo}
    const ms = this.matSombra = new T.ShaderMaterial({ glslVersion: T.GLSL3, vertexShader: SOMBRA_V, fragmentShader: NADA_F, uniforms: { uLo: this.u.uLo, uEs: this.u.uEs, uB: { value: new T.Vector3() }, uCara: { value: 0 } }, side: T.DoubleSide, colorWrite: false }); this.escS = new T.Scene(); this.meS = new T.Mesh(g, ms); this.meS.frustumCulled = false; this.escS.add(this.meS); }
  sombras(R) { this.rtS?.dispose(); this.R = R; const d = new T.DepthTexture(R * 3, R * 3, T.UnsignedIntType); d.compareFunction = T.LessEqualCompare; d.minFilter = d.magFilter = T.LinearFilter; this.rtS = new T.WebGLRenderTarget(R * 3, R * 3, { depthTexture: d, depthBuffer: true, minFilter: T.NearestFilter, magFilter: T.NearestFilter, format: T.RedFormat, type: T.UnsignedByteType }); this.u.uSombra.value = d; const h = this.u.uHueco.value; h[0].set(0, 0, 1 / 3, 1 / 3); h[1].set(0, 2 / 3, 1 / 6, 1 / 6); h[2].set(1 / 2, 2 / 3, 1 / 6, 1 / 6); this.luces.forEach((l, i) => { if (l.viva) this.pintaSombra(i); }); }
  pintaSombra(i) { const r = this.r, R = this.R, l = i ? R / 2 : R, ox = i == 2 ? R * 1.5 : 0, oy = i ? R * 2 : 0; r.setRenderTarget(this.rtS); this.rtS.scissorTest = true; this.meS.material = this.matSombra; this.matSombra.uniforms.uB.value.copy(this.luces[i].pos);
    const CAS = [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1]]; for (let c = 0; c < 6; c++) { this.rtS.viewport.set(ox + CAS[c][0] * l, oy + CAS[c][1] * l, l, l); this.rtS.scissor.copy(this.rtS.viewport); r.setRenderTarget(this.rtS); this.matSombra.uniforms.uCara.value = c; this.matSombra.uniformsNeedUpdate = true; r.clear(true, true, false); r.render(this.escS, this.quieta); } r.setRenderTarget(null); }
  farola() { const D = this.D, R = 1024, d = new T.DepthTexture(R, R, T.UnsignedIntType); d.compareFunction = T.LessEqualCompare; d.minFilter = d.magFilter = T.LinearFilter; const rt = new T.WebGLRenderTarget(R, R, { depthTexture: d, format: T.RedFormat, type: T.UnsignedByteType }), c = new T.PerspectiveCamera(34, 1, .5, 12); c.position.set(D.farola[0], D.farola[1] - .06, D.farola[2]); c.lookAt(-2, 1.45, -.25); c.updateMatrixWorld(true); this.u.uFarolaM.value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse);
    const m = new T.ShaderMaterial({ glslVersion: T.GLSL3, vertexShader: FAROLA_V, fragmentShader: NADA_F, uniforms: { uLo: this.u.uLo, uEs: this.u.uEs, uFarolaM: this.u.uFarolaM }, side: T.DoubleSide, colorWrite: false }); this.meS.material = m; this.r.setRenderTarget(rt); this.r.clear(true, true, false); this.r.render(this.escS, this.quieta); this.r.setRenderTarget(null); this.u.uFarolaS.value = d; }
  rebotes(filas) { const n = 2016 * filas * 4; this.filas = filas; const t = this.reb = new T.DataArrayTexture(new Uint16Array(n * LUCES), 2016, filas, LUCES); t.type = T.HalfFloatType; t.format = T.RGBAFormat; t.minFilter = t.magFilter = T.NearestFilter; t.needsUpdate = true; this.u.uReb.value = t; }
  ponRebote(i, S, filas) { if (!this.reb) this.rebotes(filas); this.reb.image.data.set(S, 2016 * filas * 4 * i); this.reb.addLayerUpdate(i); this.reb.needsUpdate = true; }
  quitaRebote(i) { if (this.reb) { const n = 2016 * this.filas * 4; this.reb.image.data.fill(0, n * i, n * (i + 1)); this.reb.addLayerUpdate(i); this.reb.needsUpdate = true; } }
  // calidad: {escala, msaa, reflejoMsaa, tomas, pasos, foco}
  tamano(w, h, q) { this.q = q; const r = this.r; r.setPixelRatio(1); r.setSize(w, h, false); this.u.uTomas.value = q.tomas; this.u.uPasos.value = q.pasos; for (const k of ['rtE', 'rtR', 'rtA']) this[k]?.dispose(); (this.halo || []).forEach(x => x.dispose()); const f = { type: T.HalfFloatType, format: T.RGBAFormat, minFilter: T.LinearFilter, magFilter: T.LinearFilter };
    this.W = w; this.H = h; this.rtE = new T.WebGLRenderTarget(w, h, { ...f, samples: q.msaa }); this.rtR = new T.WebGLRenderTarget(w, h, { ...f, samples: q.reflejoMsaa }); this.rtA = new T.WebGLRenderTarget(w, h, { ...f, depthBuffer: false }); this.halo = []; let a = w, b = h; for (let i = 0; i < 6 && Math.min(a, b) > 12; i++) { a = Math.ceil(a / 2); b = Math.ceil(b / 2); this.halo.push(new T.WebGLRenderTarget(a, b, { ...f, format: T.RGBAFormat, depthBuffer: false })); } this.u.uPx.value.set(w, h); this.fin.uTam2.value.set(w, h); }
  pasa(m, rt) { this.quad.material = m; this.r.setRenderTarget(rt); this.r.render(this.esq, this.quieta); }
  recorteEspejo(cam) { const E = this.D.espejo; if (cam.position.z < E.z + .02) return null; let a = 1, b = 1, c = -1, d = -1, det = false; const p = new T.Vector4(), pv = new T.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); for (const x of [-1, 1]) for (const y of [-1, 1]) { p.set(E.x + x * E.w / 2, E.y + y * E.h / 2, E.z, 1).applyMatrix4(pv); if (p.w < .02) { det = true; continue; } a = Math.min(a, p.x / p.w); c = Math.max(c, p.x / p.w); b = Math.min(b, p.y / p.w); d = Math.max(d, p.y / p.w); } if (det) { a = b = -1; c = d = 1; } a = Math.max(-1, a); b = Math.max(-1, b); c = Math.min(1, c); d = Math.min(1, d); if (c - a < .004 || d - b < .004) return null; const X = Math.floor((a + 1) / 2 * this.W), Y = Math.floor((b + 1) / 2 * this.H); return [X, Y, Math.ceil((c + 1) / 2 * this.W) - X, Math.ceil((d + 1) / 2 * this.H) - Y]; }
  // Solo lo que cae dentro de la vista, y lo cercano primero: así la gráfica no pinta lo que luego se tapa
  criba(cam, M, R) { const p = new T.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); if (R) { const x0 = R[0] / this.W * 2 - 1, y0 = R[1] / this.H * 2 - 1, sx = 2 * this.W / R[2] / 2, sy = 2 * this.H / R[3] / 2; p.premultiply(new T.Matrix4().set(sx, 0, 0, -1 - sx * x0, 0, sy, 0, -1 - sy * y0, 0, 0, 1, 0, 0, 0, 0, 1)); } const f = new T.Frustum().setFromProjectionMatrix(p), c = new T.Box3(); this.vistos = {}; for (const t of this.trozos) { c.copy(t.caja); if (M) c.applyMatrix4(M); const v = f.intersectsBox(c) && (!M || t.nombre != 'fondo'); t.m.visible = v; this.vistos[t.nombre] = v; t.m.renderOrder = v ? c.distanceToPoint(cam.position) + (/suelo|techo|fondo|frente|derecha|izquierda|molduras/.test(t.nombre) ? 20 : t.nombre == 'calle' ? 40 : 0) : 0; } this.alCribar?.(!!M, cam); }
  // s: metros de camino desde el primer clic
  dibuja(cam, s, { fuera = false } = {}) { const r = this.r, u = this.u; r.info.reset(); cam.updateMatrixWorld(); u.uOjo.value.copy(cam.position); u.uRayo.value.multiplyMatrices(cam.matrixWorld, cam.projectionMatrixInverse); this.luces.forEach((l, i) => u.uLuz.value[i].set(l.pos.x, l.pos.y, l.pos.z, l.viva ? s - l.nace : -1));
    this.pasa(this.mYa, this.rtYa); const R = this.recorteEspejo(cam), ez = u.uEspejoZ.value; this.cristal.visible = false; this.espejoVisto = !!R;
    if (R) { const M = new T.Matrix4().makeScale(1, 1, -1).setPosition(0, 0, 2 * ez), V = new T.Vector3(cam.position.x, cam.position.y, 2 * ez - cam.position.z); u.uOjoV.value = V; for (const t of this.trozos) { t.m.matrixWorld.copy(M); t.m.material = this.matReflejo; } this.criba(cam, M, R); for (const o of this.otros) { o.obj.matrixWorld.copy(M); if (o.reflejo) o.obj.material = o.reflejo; o.antes = o.obj.visible; if (o.soloDirecto) o.obj.visible = false; }
      this.rtR.scissorTest = true; this.rtR.scissor.set(...R); r.setRenderTarget(this.rtR); r.setClearColor(0, 30); r.clear(true, true, false); r.render(this.esc, cam); u.uOjoV.value = u.uOjo.value; for (const t of this.trozos) { t.m.matrixWorld.identity(); t.m.material = this.matCuarto; } for (const o of this.otros) { o.obj.matrixWorld.identity(); if (o.normal) o.obj.material = o.normal; o.obj.visible = o.antes; } u.uReflejo.value = this.rtR.texture; this.cristal.visible = true; }
    this.criba(cam); r.setRenderTarget(this.rtE); r.setClearColor(0, 30); r.clear(true, true, false); r.render(this.esc, cam);
    u.uEscena.value = this.rtE.texture; this.pasa(this.mAire, this.rtA);
    const H = this.halo; let t = this.rtA; H.forEach((h, i) => { const k = this.mBaja.uniforms; k.uT.value = t.texture; k.uP.value.set(1 / t.width, 1 / t.height); k.uPrimero.value = i ? 0 : 1; this.pasa(this.mBaja, h); t = h; }); for (let i = H.length - 1; i > 0; i--) { const k = this.mSube.uniforms; k.uT.value = H[i].texture; k.uP.value.set(.5 / H[i].width, .5 / H[i].height); this.pasa(this.mSube, H[i - 1]); }
    this.fin.uT.value = this.rtA.texture; this.fin.uHalo.value = H[0].texture; this.pasa(this.q.foco && this.fin.uDesenfoque.value > 0 ? this.mFoco : this.mFin, null); }
}
