// Material único de la sala: textura en matriz + luz horneada por vértice + una sola luz calculada (la llama). También viste las manos.
import * as THREE from 'three';
import { CIELO, SALIDA } from './glsl.js';
import { ESCALA_LUZ } from './luz.js';
import { material } from './mundo.js';
import { VENTANAS, SALA, FONDO_VIDRIO } from './sala.js';

const f = (x) => x.toFixed(4), VN = VENTANAS[0], x0 = VN.u[0] - SALA.lado, x1 = VN.u[1] - SALA.lado;

/** deforma: cambia p y n en el vértice. varia: lo que pasa del vértice al fragmento. tinta: retoca el color propio (alb). brilla: suma luz propia (col). */
export function matInterior({ fija = false, deforma = '', atributos = '', varia = '', tinta = '', brilla = '', declara = '', propios = {} } = {}) {
  return material({
    vertexShader: `
    attribute vec4 aTan; attribute vec4 aCol; ${fija ? 'uniform vec4 uLuzFija;' : 'attribute vec4 aLuz;'} ${atributos} ${varia}
    varying vec3 vP, vN, vT, vB; varying vec2 vUv; varying vec3 vTinte; varying vec4 vLuz; varying float vCapa;
    void main(){
      vec3 p = position, n = normal; ${deforma}
      vec4 w = modelMatrix * vec4(p, 1.0); vP = w.xyz; mat3 R = mat3(modelMatrix); vN = normalize(R * n); vT = normalize(R * aTan.xyz); vB = cross(vN, vT) * sign(aTan.w);
      vUv = uv; vTinte = aCol.rgb * aCol.rgb * 2.0; vCapa = floor(aCol.a * 255.0 + 0.5);
      vec4 l = ${fija ? 'uLuzFija' : 'aLuz'}; vLuz = l * l * vec4(${ESCALA_LUZ.map(f).join(', ')});
      gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `
    precision highp float; precision highp sampler2DArray;
    uniform sampler2DArray tA, tB; uniform vec3 uLamp; uniform float uLampI, uVentN, uPenumbra; uniform vec3 uDestV; ${varia} ${declara}
    varying vec3 vP, vN, vT, vB; varying vec2 vUv; varying vec3 vTinte; varying vec4 vLuz; varying float vCapa; ${CIELO} ${SALIDA}
    void main(){
      float capa = floor(vCapa + 0.5); vec4 a = texture(tA, vec3(vUv, capa)), b = texture(tB, vec3(vUv, capa));
      vec3 alb = a.rgb * a.rgb * mix(vTinte, vec3(1.0), b.a); float g = a.a, metal = b.b; ${tinta}
      vec3 Ng = normalize(vN); vec2 nx = b.xy * 2.0 - 1.0; vec3 N = normalize(Ng + vT * nx.x + vB * nx.y), V = normalize(cameraPosition - vP);
      // llama: visibilidad horneada, distancia y ángulo al vuelo
      vec3 L = uLamp - vP; float d2 = dot(L, L); L *= inversesqrt(d2); float at = vLuz.x * uLampI / (d2 + 0.03); const vec3 CALIDA = vec3(1.0, 0.47, 0.155);
      vec3 cal = CALIDA * (at * max(dot(N, L), 0.0) + vLuz.y * uLampI);
      // cielo: horneado, y con el relieve inclinado hacia la ventana grande
      vec3 hN = vec3(0.4, 1.2, -1.65) - vP; float rel = 1.0 + 1.3 * dot(N - Ng, normalize(hN)); vec3 FRIA = mix(uHorizonte, uClaro, 0.45) * 2.5; // el cielo es más oscuro de lo que pide la sala
      vec3 fri = FRIA * (vLuz.z * rel * (uVentN + uDestV.x) + vLuz.w * (1.0 + uDestV.y));
      if (uDestV.z > 0.002) { vec3 Ld = normalize(vec3(uRayo.x, 0.4, uRayo.y)); float tv = (${f(-SALA.medio - FONDO_VIDRIO)} - vP.z) / min(Ld.z, -0.001), a = 0.008 + 0.012 * tv; vec2 q = vP.xy + Ld.xy * tv;
        float sol = smoothstep(-a, a, q.x - ${f(x0 + 0.045)}) * smoothstep(-a, a, ${f(x1 - 0.045)} - q.x) * smoothstep(-a, a, q.y - ${f(VN.v[0] + 0.045)}) * smoothstep(-a, a, ${f(VN.v[1] - 0.045)} - q.y) * smoothstep(-a, a, abs(q.x - ${f(VN.montantes[0] - SALA.lado)}) - 0.03) * smoothstep(-a, a, abs(q.y - ${f(VN.travesanos[0])}) - 0.012);
        fri += FRIA * sol * max(dot(N, Ld), 0.0) * uDestV.z * min(vLuz.z * 14.0, 1.0) * 0.75; }
      vec3 col = alb * (1.0 - 0.85 * metal) * (cal * 0.96 + fri * 7.5 * uPenumbra);
      // brillos: la llama, y la ventana norte reflejada con su perspectiva
      float s = exp2(1.0 + 8.0 * g); vec3 H = normalize(L + V); float nv = max(dot(N, V), 0.0), fr = pow(1.0 - nv, 5.0); vec3 F0 = mix(vec3(0.04), alb, metal), F = F0 + (1.0 - F0) * fr * g;
      col += CALIDA * F * (at * max(dot(N, L), 0.0) * (s + 2.0) * 0.125 * pow(max(dot(N, H), 0.0), s));
      vec3 R = reflect(-V, N); float t = (${f(-SALA.medio - FONDO_VIDRIO)} - vP.z) / min(R.z, -0.001), an = 0.02 + (1.0 - g) * t * 0.55; vec2 h = vP.xy + R.xy * t;
      float ven = step(R.z, -0.001) * smoothstep(-an, an, h.x - ${f(x0)}) * smoothstep(-an, an, ${f(x1)} - h.x) * smoothstep(-an, an, h.y - ${f(VN.v[0])}) * smoothstep(-an, an, ${f(VN.v[1])} - h.y);
      vec3 ref = metal * (fri * 2.0 + CALIDA * vLuz.y * uLampI * 1.3); if (ven > 0.0) ref += mix(uHorizonte * 0.35, cieloLiso(R), smoothstep(-0.12, 0.03, R.y)) * (ven * min(vLuz.z * 9.0, 1.0) * 1.6); // el cielo, sólo donde se refleja
      col += F * g * ref;
      ${brilla} gl_FragColor = vec4(salida(col), 1.0); }`,
  }, propios);
}

export function geometria(p) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(p.nor, 4, true)); g.setAttribute('aTan', new THREE.BufferAttribute(p.tan, 4, true));
  g.setAttribute('uv', new THREE.BufferAttribute(p.uv, 2)); g.setAttribute('aCol', new THREE.BufferAttribute(p.col, 4, true)); if (p.luz) g.setAttribute('aLuz', new THREE.BufferAttribute(p.luz, 4, true));
  g.setIndex(new THREE.BufferAttribute(p.n < 65536 ? new Uint16Array(p.ind) : p.ind, 1)); g.computeBoundingSphere(); return g;
}
