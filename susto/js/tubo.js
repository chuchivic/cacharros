// La pared: una sola malla que se dobla por donde va el recorrido. Lo dibujado en ella va por segundos y no por metros (vTau), así que
// a más velocidad se estira y nunca pasan más de dos cosas grandes por segundo.
import * as THREE from 'three';
import { material, DOBLA, TRAMOS } from './mundo.js';
import { PIEL } from './ruta.js';

export function tubo(lados = 44) {
  const n = TRAMOS - 2, P = new Float32Array(n * (lados + 1) * 3), I = []; for (let i = 0, q = 0; i < n; i++) for (let j = 0; j <= lados; j++) { P[q++] = j / lados; P[q++] = i + 1; P[q++] = 0; }
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < lados; j++) { const a = i * (lados + 1) + j, b = a + lados + 1; I.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setIndex(I);
  const m = new THREE.Mesh(g, material({ side: THREE.DoubleSide, propios: { uFin: { value: PIEL } },
    vert: DOBLA + /* glsl */`varying vec3 vP, vN, vT, vB; varying vec4 vZ; varying vec4 vQ;
      void main(){ int i = int(position.y); vec4 p = texelFetch(tVia, ivec2(i, 0), 0), t = texelFetch(tVia, ivec2(i, 1), 0), w = texelFetch(tVia, ivec2(i, 3), 0); vZ = texelFetch(tVia, ivec2(i, 2), 0); float a = position.x * 6.283185;
        vec3 D, A; marco(t.xyz, D, A); float sv = w.y, k = 1.0 + (0.055 * sin(2.0 * a + sv * 0.11) + 0.035 * sin(3.0 * a - sv * 0.17)) * (1.0 - 0.5 * vZ.w), r = p.w * k; vec3 e = D * cos(a) + A * sin(a);
        float dr = (texelFetch(tVia, ivec2(i + 1, 0), 0).w - texelFetch(tVia, ivec2(i - 1, 0), 0).w) / 1.5; vP = p.xyz + e * r; vN = normalize(-e + t.xyz * dr); vT = t.xyz; vB = cross(t.xyz, e); vQ = vec4(position.x, t.w, uW0 + float(i) * 0.75, w.x); gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }`,
    frag: /* glsl */`varying vec3 vP, vN, vT, vB; varying vec4 vZ; varying vec4 vQ; uniform float uFin;
      void main(){ if (vQ.z + uS > uFin) discard;
        float ox = vZ.x, cor = vZ.y, pul = vZ.z, cap = vZ.w, tau = vQ.y, rel = vQ.z, luz = vQ.w, a = vQ.x; vec3 d = vP - cameraPosition; float l = length(d); vec3 v = d / l;
        // fibras a lo largo, que se ven como estelas, y pliegues de musculo que cruzan despacio
        vec2 q = vec2(tau * 0.10, a * 3.0 + tau * 0.045); float fa = texture2D(tRuido, q).r, fb = texture2D(tRuido, q + vec2(0.0, 0.016)).r, gr = texture2D(tRuido, vec2(tau * 0.055, a - tau * 0.03)).g, gm = texture2D(tRuido, vec2(tau * 0.16 + 0.4, a * 2.0 + tau * 0.03)).b;
        float x = 6.28318 * (tau * 1.55 + (gm - 0.5) * 0.55 + 0.07 * sin(a * 12.566)), an = sin(x), anillo = 0.5 + 0.5 * cos(x), fa1 = mix(0.85, 1.0, cor) * (1.0 - 0.75 * cap) * (1.0 - 0.8 * pul);
        vec3 n = normalize(normalize(vN) + vT * an * 0.55 * fa1 + vB * (fa - fb) * (4.0 + 5.0 * cor));
        // luz que atraviesa la pared: mas por arriba, y por manchas grandes
        float arriba = 0.5 - 0.5 * vN.y, fina = smoothstep(0.30, 0.74, gr + (gm - 0.5) * 0.35), pasa = (0.07 + 0.80 * arriba * arriba) * (0.12 + 1.05 * fina) * luz;
        float cerca = max(dot(-v, n), 0.0), pliegue = mix(0.75, smoothstep(0.02, 0.80, anillo), fa1);
        vec3 c = mix(sombra(ox), carne(ox), 0.25 + 0.75 * pliegue * (0.45 + fa * 0.75)); c *= 0.28 + 0.85 * arriba + 0.30 * cerca; c *= 0.40 + 0.60 * pliegue; c += detras(ox) * pasa * (0.22 + 0.78 * pliegue) * (0.85 + 0.15 * late(rel));
        // venillas: ramas oscuras y finas dentro de la pared
        vec4 ce = texture2D(tCel, vec2(tau * 0.11 + gm * 0.10, a + gr * 0.12)); float vena = smoothstep(0.16, 0.02, ce.g) * (1.0 - cor * 0.6) * (1.0 - pul); c = mix(c, sombra(ox) * 1.6, vena * 0.55 * (1.0 - cap));
        // pulmones: burbujas de aire al otro lado, con la luz fria de fuera
        if (pul > 0.01) { vec4 b = texture2D(tCel, vec2(tau * 0.20, a + tau * 0.03)); float r = b.r * 1.16, borde = smoothstep(0.02, 0.30, b.g), cu = sqrt(max(0.0, 1.0 - r * r * 0.9)); vec3 aire = mix(vec3(0.020, 0.075, 0.20), vec3(0.16, 0.50, 0.72), smoothstep(0.30, 1.0, cu) * (0.25 + 0.95 * arriba)); aire += vec3(0.95, 0.92, 0.80) * smoothstep(0.20, 0.0, length(vec2(b.r - 0.34, (b.b - 0.62) * 1.4))) * 0.7; aire += detras(ox) * (0.10 + 0.55 * pow(smoothstep(0.55, 0.05, b.g), 2.0)); c = mix(c, mix(carne(ox) * (0.7 + 0.9 * arriba), aire * (0.75 + 0.45 * b.a), borde), pul * 0.92); }
        // capilares: el mosaico de celulas finas de la pared, con su nucleo, y la luz de la piel
        if (cap > 0.01) { vec4 b = texture2D(tCel, vec2(tau * 0.16, a)); float borde = smoothstep(0.0, 0.12, b.g), nu = smoothstep(0.24, 0.12, b.r); vec3 m = mix(carne(ox) * 0.95, vec3(1.40, 0.40, 0.22), 0.10 + 0.60 * arriba * arriba + 0.22 * b.a) * (0.55 + 0.45 * borde) ; m = mix(m, vec3(0.75, 0.10, 0.10), nu * 0.55); c = mix(c, m * (0.65 + 0.45 * luz), cap * 0.85); }
        // brillo mojado, con la luz que viene de delante
        vec3 r = reflect(v, n); float es = pow(max(dot(r, normalize(vT + vec3(0.0, 0.7, 0.0))), 0.0), 14.0); c += mix(detras(ox), vec3(1.0, 0.9, 0.8), 0.18) * es * 0.34 * smoothstep(1.5, 5.0, l);
        // la adrenalina: una ola dorada que te adelanta
        float ad = (rel - uAdr) / 15.0; c += vec3(1.25, 0.58, 0.09) * exp(-ad * ad) * (0.25 + 0.75 * fa) * (0.45 + 0.55 * pliegue) * smoothstep(-24.0, -4.0, uAdr);
        c = bruma(c, l + 90.0 * smoothstep(-9.0, -27.0, rel), ox, luz); gl_FragColor = vec4(revela(c), 1.0); }` }));
  m.frustumCulled = false; m.name = 'tubo'; m.renderOrder = 5; return m;
}
