// El estudio: una caja de luz grande que se mueve con el dedo, un recorte por detrás y casi nada más.
// Todos los materiales comparten este GLSL, así que piel, ojos y dientes reciben exactamente la misma luz.
import * as T from '../vendor/three/three.min.js';

export const uLuz = {
  uCaja: { value: new T.Vector3() }, uCajaX: { value: new T.Vector3() }, uCajaY: { value: new T.Vector3() }, uCajaN: { value: new T.Vector3() }, uClave: { value: new T.Vector3(3.3, 3.12, 2.86) },
  uRecorte: { value: new T.Vector3(46, 26, -44) }, uRecorteC: { value: new T.Vector3(1.5, 1.85, 2.3) }, uRelleno: { value: 1 },
  uSombra: { value: null }, uSombraM: { value: new T.Matrix4() }, uSombra2: { value: null }, uSombraM2: { value: new T.Matrix4() }, uSombraP: { value: new T.Vector4(1/1024, .05, 60, 12) }, uCam: { value: new T.Vector3() }, uT: { value: 0 },
};
export const CAJA = { w: 17, h: 23 };

export const GLSL_LUZ = /* glsl */`
precision highp float; precision highp sampler2D;
uniform vec3 uCaja, uCajaX, uCajaY, uCajaN, uClave, uRecorte, uRecorteC, uCam; uniform float uRelleno, uT; uniform sampler2D uSombra; uniform mat4 uSombraM; uniform vec4 uSombraP; uniform sampler2D uSombra2; uniform mat4 uSombraM2;
const float PI = 3.14159265;
float ruidoP(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
float az(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float ruido3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(mix(az(i), az(i+vec3(1,0,0)), f.x), mix(az(i+vec3(0,1,0)), az(i+vec3(1,1,0)), f.x), f.y), mix(mix(az(i+vec3(0,0,1)), az(i+vec3(1,0,1)), f.x), mix(az(i+vec3(0,1,1)), az(i+vec3(1,1,1)), f.x), f.y), f.z); }
// Sombra de la caja: penumbra que crece con la distancia a lo que tapa
float sombra(vec3 P, vec3 N) {
  vec4 q = uSombraM * vec4(P + N * .09, 1.); vec3 s = q.xyz / q.w * .5 + .5; if (s.z > .9999 || s.x < 0. || s.y < 0. || s.x > 1. || s.y > 1.) return 1.;
  float a = ruidoP(gl_FragCoord.xy + fract(uT * 7.13) * 61.) * 6.2831853, zr = 1. - s.z, cerca = 0., n = 0.; int K = int(uSombraP.w); vec2 c = vec2(cos(a), sin(a)); mat2 R = mat2(c.x, c.y, -c.y, c.x);
  for (int i = 0; i < 8; i++) { float r = sqrt((float(i) + .5) / 8.), t = float(i) * 2.39996; float z = texture(uSombra, s.xy + R * vec2(cos(t), sin(t)) * r * .028).r; if (z < s.z - .0009) { cerca += z; n += 1.; } }
  if (n < .5) return 1.; float pen = clamp((s.z - cerca / n) * 1.25, .0014, .03), l = 0.;
  for (int i = 0; i < K; i++) { float r = sqrt((float(i) + .5) / float(K)), t = float(i) * 2.39996 + 1.; l += step(s.z - .0007 - pen * r * .1, texture(uSombra, s.xy + R * vec2(cos(t), sin(t)) * r * pen).r); }
  return l / float(K);
}
float sombraRecorte(vec3 P, vec3 N) {
  vec4 q = uSombraM2 * vec4(P + N * .16, 1.); vec3 s = q.xyz / q.w * .5 + .5; if (s.z > .9999 || s.x < 0. || s.y < 0. || s.x > 1. || s.y > 1.) return 1.; float a = ruidoP(gl_FragCoord.yx + 17.) * 6.2831853, l = 0.;
  for (int i = 0; i < 6; i++) { float r = sqrt((float(i) + .5) / 6.) * .012, t = float(i) * 2.39996 + a; l += step(s.z - .0012, texture(uSombra2, s.xy + vec2(cos(t), sin(t)) * r).r); } return l / 6.;
}
// Ambiente del estudio: negro cálido abajo, frío arriba
vec3 ambiente(vec3 N) { return uRelleno * (mix(vec3(.050, .040, .036), vec3(.100, .108, .125), N.y * .5 + .5) + vec3(.05, .046, .044) * max(0., N.z)); }
float cosArea(float c, float s) { c = clamp((c + s) / (1. + s), 0., 1.); return c * mix(c, 1., .6); }
// Reflejo de la caja en una superficie casi espejo. b = desenfoque en cm sobre la caja
float reflejoCaja(vec3 P, vec3 R, float b) {
  float d = dot(R, uCajaN); if (d > -.02) return 0.; float t = dot(uCaja - P, uCajaN) / d; if (t < 0.) return 0.; vec3 h = P + R * t - uCaja; float w = length(uCajaX), H = length(uCajaY); vec2 q = vec2(dot(h, uCajaX) / w, dot(h, uCajaY) / H);
  vec2 e = abs(q) - vec2(w, H) + 2.; float sd = length(max(e, 0.)) + min(max(e.x, e.y), 0.) - 2.; float centro = 1. - .35 * smoothstep(0., 1.4, length(q / vec2(w, H)));
  return (1. - smoothstep(-b, b, sd)) * centro * (w * H) / ((w + b * .6) * (H + b * .6));
}
// Tu pantalla, apenas: un rectángulo tenue delante de sus ojos
float reflejoPantalla(vec3 P, vec3 R) { if (R.z < .05) return 0.; float t = (uCam.z - P.z) / R.z; vec2 q = (P + R * t).xy - uCam.xy; vec2 e = abs(q) - vec2(7., 10.); return 1. - smoothstep(-4., 4., max(e.x, e.y)); }
float ggx(float nh, float a) { float a2 = a*a, d = nh*nh*(a2-1.)+1.; return a2/(PI*d*d); }
float visG(float nl, float nv, float a) { float k = a*.5; return .25/((nl*(1.-k)+k)*(nv*(1.-k)+k)); }
// Brillo de una luz con tamaño: se ensancha la rugosidad con el ángulo que ocupa
float brillo(vec3 N, vec3 V, vec3 L, float r, float f0, float ang) { vec3 H = normalize(L+V); float nl = max(0., dot(N,L)), nv = max(.02, dot(N,V)), nh = max(0., dot(N,H)), a = r*r, a1 = min(1., a + ang*.5), F = f0 + (1.-f0)*pow(1.-max(0., dot(V,H)), 5.); return ggx(nh, a1) * (a/a1)*(a/a1) * visG(nl, nv, a) * F * nl * (a1/a); }
`;

export function ponLuz(az, el, centro) {
  const d = 82, p = new T.Vector3(Math.sin(az)*Math.cos(el), Math.sin(el), Math.cos(az)*Math.cos(el)), n = p.clone().negate(), x = new T.Vector3(0, 1, 0).cross(p).normalize(), y = p.clone().cross(x);
  uLuz.uCaja.value.copy(p).multiplyScalar(d).add(centro); uLuz.uCajaN.value.copy(n); uLuz.uCajaX.value.copy(x).multiplyScalar(CAJA.w); uLuz.uCajaY.value.copy(y).multiplyScalar(CAJA.h);
}

// Mapa de sombras propio (profundidad desde la caja)
export class Sombras {
  constructor(n = 1024, cual = 0) { this.cual = cual ? ['uSombra2', 'uSombraM2'] : ['uSombra', 'uSombraM']; this.cam = new T.PerspectiveCamera(32, 1, 30, 130); this.mat = new T.ShaderMaterial({ side: T.DoubleSide, vertexShader: 'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'void main(){gl_FragColor=vec4(1.);}' }); this.tam(n); }
  tam(n) { if (n === this.n) return; this.n = n; this.rt?.dispose(); this.rt = new T.WebGLRenderTarget(n, n, { depthTexture: new T.DepthTexture(n, n, T.UnsignedIntType), minFilter: T.NearestFilter, magFilter: T.NearestFilter, generateMipmaps: false }); uLuz[this.cual[0]].value = this.rt.depthTexture; }
  dibujar(r, escena, centro, desde = uLuz.uCaja.value) { const c = this.cam; c.position.copy(desde); c.lookAt(centro); c.updateMatrixWorld(); escena.overrideMaterial = this.mat; r.setRenderTarget(this.rt); r.clear(); r.render(escena, c); escena.overrideMaterial = null; r.setRenderTarget(null); uLuz[this.cual[1]].value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); }
}
