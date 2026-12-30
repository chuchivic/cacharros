// La luz, igual para todo: cada vela es una llama, y arriba hay una claraboya fría que recorta el agua.
export const MAXV = 30;
export const LUZ = /* glsl */`
uniform vec4 uVela[${MAXV}]; uniform int uNV; uniform float uNoche;
const vec3 CALIDO = vec3(1., .52, .19);
// luz que llega a un punto (suave por detrás, k)
vec3 velas(vec3 p, vec3 n, float k) { vec3 s = vec3(0.); for (int i = 0; i < uNV; i++) { if (uVela[i].w < .01) continue; vec3 d = uVela[i].xyz - p; float r2 = dot(d, d) + .0006; float c = max(0., (dot(n, d) * inversesqrt(r2) + k) / (1. + k)); s += CALIDO * uVela[i].w * c * .0052 / r2; } return s; }
// lo que se ve mirando desde p hacia d: las llamas como palitos de luz, y la claraboya
vec3 llamas(vec3 p, vec3 d, float a) { vec3 s = vec3(0.); for (int i = 0; i < uNV; i++) { if (uVela[i].w < .01) continue; vec3 q = uVela[i].xyz - p; float t = dot(q, d); if (t < 0.) continue; vec3 e = q - d * t; e.y *= .42; float w = .0052 + a * t; s += vec3(1., .66, .3) * uVela[i].w * exp(-dot(e, e) / (w * w)) * .000085 / (w * w); } return s; }
vec3 cuarto(vec3 d) { float y = d.y; vec3 c = mix(vec3(.012, .010, .012), vec3(.018, .028, .045), smoothstep(-.2, .9, y)); float v = smoothstep(.62, .8, y) * smoothstep(.62, .3, abs(d.x + .25)) * smoothstep(.5, .1, abs(d.z + .32)); float w = smoothstep(.1, .0, abs(d.x - .82)) * smoothstep(-.05, .2, y) * smoothstep(.85, .5, y); return c + vec3(.62, .82, 1.15) * (v * 1.5 + w * .5) * uNoche; }
vec3 clara(vec3 n) { return vec3(.32, .45, .68) * .13 * uNoche * max(0., dot(n, normalize(vec3(-.25, .85, -.3))) * .6 + .4); }
`;
