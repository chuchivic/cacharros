// Lo transparente de cerca: los vidrios de las ventanas y la llama del quinqué.
import * as THREE from 'three';
import { CIELO, SALIDA } from './glsl.js';
import { material } from './mundo.js';
import { VIDRIOS, LAMPARA, HOJA } from './sala.js';
import { GLSL_HOJA, GLSL_GOTA, AZOTE, enAtlas } from './lluvia.js';

const MEZCLA = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }; // color ya multiplicado por alfa

export function vidrios() {
  const pos = [], nor = [], uv = [], tam = [], ind = [], atl = [];
  VIDRIOS.forEach((v, i) => { const k = pos.length / 3; for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { pos.push(v.o[0] + v.U[0] * v.w * a, v.o[1] + v.h * b, v.o[2] + v.U[2] * v.w * a); nor.push(...v.n); uv.push(v.w * a, v.h * b); tam.push(v.w, v.h); atl.push(...enAtlas(i, v.w * a, v.h * b), AZOTE[v.muro], v.hoja ? 1 : 0); } ind.push(k, k + 1, k + 2, k, k + 2, k + 3); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aTam', new THREE.Float32BufferAttribute(tam, 2)); g.setAttribute('aSitio', new THREE.Float32BufferAttribute(atl, 4)); g.setIndex(ind);
  const m = new THREE.Mesh(g, material({ ...MEZCLA, side: THREE.DoubleSide,
    vertexShader: `attribute vec2 aTam; attribute vec4 aSitio; varying vec3 vP, vN; varying vec2 vUv, vT; varying vec4 vS; ${GLSL_HOJA} void main(){ vP = enHoja(position, aSitio.w); vN = aSitio.w < 0.5 ? normal : vec3(normal.x * uHoja.x + normal.z * uHoja.y, 0.0, -normal.x * uHoja.y + normal.z * uHoja.x); vUv = uv; vT = aTam; vS = aSitio; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }`,
    fragmentShader: `precision highp float; uniform vec3 uLamp; uniform float uLampI, uTiembla, uMoja, uVaho; uniform vec2 uLamina, uHoja; uniform sampler2D tGotas, tBarrido, tAgua; varying vec3 vP, vN; varying vec2 vUv, vT; varying vec4 vS; ${CIELO} ${SALIDA} ${GLSL_GOTA}
    void main(){
      vec3 V = normalize(cameraPosition - vP); float s = sign(dot(vN, V)), nv = abs(dot(vN, V)); vec3 N = vN * s; float F = 0.075 + 0.8 * pow(1.0 - nv, 5.0);
      // salitre y vaho, sobre todo en los bordes y abajo
      vec4 r = texture2D(tRuido, vUv * 0.9 + vP.xz * 0.37), r2 = texture2D(tRuido, vUv * 5.0); vec2 b = min(vUv, vT - vUv); float borde = exp(-min(b.x, b.y) * 26.0) + 0.55 * exp(-b.y * 9.0) * step(vUv.y, vT.y * 0.5);
      float vaho = clamp(borde * (0.35 + 0.9 * r.r) + 0.05 * r2.g, 0.0, 1.0) * 0.42 + smoothstep(0.62, 0.8, r2.g * 0.7 + r.b * 0.4) * 0.05;
      // vaho: más abajo y hacia los bordes. Por donde ha pasado una gota queda el vidrio limpio
      vec2 ba = texture2D(tBarrido, vS.xy).rg; float barrido = max(ba.r, ba.g), seco = 1.0 - smoothstep(0.15, 0.75, barrido), alto = vP.y; vaho += uVaho * uMoja * (0.1 + 0.3 * exp(-min(b.x, b.y) * 10.0) + 0.3 * smoothstep(1.15, 0.45, alto) * (0.4 + r.r)) * (0.55 + 0.9 * r.b) * (0.12 + 0.88 * seco); vaho = min(vaho + 0.3 * smoothstep(0.02, 0.34, ba.g) * (1.0 - smoothstep(0.5, 0.72, ba.g)) * (0.6 + 0.6 * r2.r), 0.62); // el calor de la mano empaña alrededor; según se cierra, la huella se empaña también y luego se va
      vec3 luz = mix(uHorizonte, uClaro, 0.45) * (1.0 + uDestello);
      // la rociada de la ola grande: una lámina que lo tapa de golpe, adelgaza y se abre en regueros. uLamina: segundos desde que llegó, y si la hay
      float lam = 0.0, pega = uLamina.y * smoothstep(0.3, 0.95, vS.z) * (vS.w < 0.5 ? 1.0 : smoothstep(0.8, 1.0, uHoja.x)); vec3 tono = vec3(0.0), tuerce = vec3(0.0);
      if (pega > 0.01) {
        float e = uLamina.x, h = clamp((vP.y - ${HOJA.y[0].toFixed(3)}) / ${(HOJA.y[1] - HOJA.y[0]).toFixed(3)}, 0.0, 1.0), corre = 0.9 * e - 0.05 * e * e, x = vP.x + 0.7 * vP.z; x += 0.012 * sin(vP.y * 9.0 + x * 7.0);
        float hilo = texture2D(tRuido, vec2(x * 2.1, vP.y * 0.08 + corre * 0.06)).g, fino = texture2D(tRuido, vec2(x * 6.5 + 0.4, vP.y * 0.24 + corre * 0.3)).r, bulle = texture2D(tRuido, vec2(x * 2.3, vP.y * 0.9 + corre * 1.3)).g;
        float grueso = 1.3 - 2.1 * smoothstep(0.3, 6.2, e + 1.1 * h) + ((hilo - 0.5) * 2.6 + (fino - 0.5) * 0.9) * smoothstep(0.3, 1.8, e); lam = pega * smoothstep(0.0, 0.16, e + 0.16 * (bulle - 0.5)) * smoothstep(-0.1, 0.8, grueso);
        vec2 pen = (texture2D(tAgua, vec2(x * 0.8, vP.y * 0.24 + corre * 0.45)).xy - 0.5) * 0.7 + vec2((fino - 0.5) * 0.7 + (hilo - 0.5) * 0.6, (bulle - 0.5) * 0.5); vec3 X = vec3(N.z, 0.0, -N.x) * s; tuerce = pen.x * X + vec3(0.0, pen.y, 0.0); vec3 d = normalize(-V - 0.7 * tuerce); // lo de fuera se ve a través, torcido: el horizonte baila
        tono = mix(luz * vec3(0.3, 0.36, 0.38) * (0.7 + 0.6 * fino), cieloLiso(d) * 0.92, smoothstep(-0.2, 0.08, d.y)) * (0.8 + 0.4 * hilo); tono = mix(tono, luz * (0.3 + 1.0 * bulle * (0.4 + 1.1 * fino)), (1.0 - smoothstep(0.1, 1.5, e)) * (0.45 + 0.8 * bulle)); // y al principio viene blanca
        lam *= mix(0.97, 0.45, smoothstep(0.6, 3.5, e)); vaho *= 1.0 - lam;
      }
      // la llama reflejada: a qué distancia pasa de ella el rayo rebotado
      vec3 Nt = normalize(N + uTiembla * 0.007 * vec3(sin(uT * 173.0 + vP.y * 5.0), sin(uT * 211.0 + vP.x * 7.0 + vP.z * 5.0), sin(uT * 191.0 + vP.y * 4.0)) + 0.22 * lam * tuerce); // el vidrio tiembla en su plomo y mueve el reflejo
      vec3 R = reflect(-V, Nt), L = uLamp - vP; float t = max(dot(L, R), 0.0); vec3 q = L - R * t; q.y *= 0.62; float d = length(q); const vec3 CAL = vec3(1.0, 0.47, 0.155);
      vec3 ref = max(step(0.0, s), step(0.5, vS.w)) * uLampI * F * (CAL * (exp(-d * d * 9000.0) * 9.0 + exp(-d * 16.0) * 0.55) + CAL * 0.045); // y la sala, apenas
      vec3 vh = luz * 0.72 + CAL * uLampI * 0.1 / (dot(L, L) + 0.4) * step(0.0, s);
      vec3 col = salida(vh) * vaho; float alfa = vaho;
      // rocío: gotas menudas que nacen, se borran al pasar una gorda y vuelven a salir
      vec4 g = texture2D(tGotas, vUv * 3.1 + vS.xy * 3.0); float cuantas = uMoja * vS.z * (0.1 + 0.55 * r.g + 0.2 * r2.r) * seco * (1.0 - lam), a = g.b * smoothstep(0.0, 0.12, cuantas - g.a) * 0.9;
      if (a > 0.004) { vec3 c = salida(enGota(g.xy * 2.0 - 1.0, vec3(N.z, 0.0, -N.x) * s, -V, N, L, uLampI * step(0.0, s))); col = mix(col, c, a); alfa = mix(alfa, 1.0, a); }
      if (lam > 0.0) { tono += CAL * uLampI * 0.008 / (dot(L, L) + 0.4) * step(0.0, s); col = mix(col, salida(tono), lam); alfa = mix(alfa, 1.0, lam); }
      gl_FragColor = vec4(col + (1.0 - exp(-ref * 1.6)), alfa); } // el reflejo se suma ya en gamma: con la curva entera dejaría un velo gris`,
  })); m.renderOrder = 40; m.name = 'vidrios'; return m;
}

/** Llama, tubo de vidrio y halo. Cuelgan de la lámpara. */
export function llama() {
  const g = new THREE.Group(), y = LAMPARA.llama, cartel = (w, h, dy, frag, orden) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), material({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    vertexShader: `varying vec2 vUv; varying float vI; void main(){ vUv = uv * 2.0 - 1.0; vec4 c = modelMatrix * vec4(0.0, 0.0, 0.0, 1.0); vec3 v = normalize(vec3(cameraPosition.x - c.x, 0.0, cameraPosition.z - c.z)), d = vec3(v.z, 0.0, -v.x); vI = d.z; gl_Position = projectionMatrix * viewMatrix * vec4(c.xyz + d * position.x * ${w.toFixed(3)} + vec3(0.0, position.y * ${h.toFixed(3)}, 0.0), 1.0); }`,
    fragmentShader: `precision highp float; uniform float uT, uLampI, uAire; uniform sampler2D tRuido; varying vec2 vUv; varying float vI; void main(){ ${frag} }` })); m.position.y = y + dy; m.renderOrder = orden; m.frustumCulled = false; g.add(m); };
  cartel(0.034, 0.075, 0.018, `vec2 p = vUv; float n = texture2D(tRuido, vec2(p.x * 0.1, p.y * 0.12 - uT * 0.55)).r - 0.5; float su = smoothstep(-0.8, 1.0, p.y), n2 = texture2D(tRuido, vec2(p.x * 0.12 + 0.4, p.y * 0.16 - uT * 1.7)).g - 0.5; p.x += n * 0.5 * smoothstep(-0.6, 1.0, p.y) + uAire * su * (n2 * 2.4 - vI * 0.5); p.y += uAire * (0.22 + n2 * 0.9); float an = 0.62 * sqrt(max(0.0, 1.0 - p.y)) * smoothstep(-1.0, -0.45, p.y); float d = abs(p.x) / max(an, 0.02); float c = (1.0 - smoothstep(0.35, 1.0, d)) * (1.0 - smoothstep(0.5, 0.98, p.y));
    vec3 col = mix(vec3(1.0, 0.42, 0.08), vec3(1.0, 0.86, 0.56), (1.0 - smoothstep(0.1, 0.9, d))) * c; col = mix(col, vec3(0.12, 0.2, 0.55) * c, (1.0 - smoothstep(-0.9, -0.55, p.y))); gl_FragColor = vec4(col * uLampI, 0.0);`, 42);
  cartel(0.7, 0.7, 0.02, 'float d = length(vUv); float a = exp(-d * 5.5) - 0.0041; gl_FragColor = vec4(vec3(1.0, 0.5, 0.17) * max(a, 0.0) * 0.32 * uLampI, 0.0);', 43);
  const perfil = [[0.027, -0.012], [0.03, 0.0], [0.039, 0.03], [0.036, 0.062], [0.025, 0.095], [0.0215, 0.14], [0.022, 0.19]].map(([a, b]) => new THREE.Vector2(a, b + y));
  const tubo = new THREE.Mesh(new THREE.LatheGeometry(perfil, 28), material({ ...MEZCLA, side: THREE.DoubleSide,
    vertexShader: 'varying vec3 vP, vN; varying float vY; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; vN = mat3(modelMatrix) * normal; vY = position.y; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `precision highp float; uniform float uLampI; varying vec3 vP, vN; varying float vY; ${CIELO} void main(){ vec3 V = normalize(cameraPosition - vP); float f = pow(1.0 - abs(dot(normalize(vN), V)), 3.0); vec3 c = vec3(1.0, 0.62, 0.3) * uLampI * (0.03 + 0.5 * f) + mix(uHorizonte, uClaro, 0.5) * f * 0.6; float hollin = smoothstep(${(y + 0.09).toFixed(3)}, ${(y + 0.2).toFixed(3)}, vY) * 0.22; gl_FragColor = vec4(c * 0.6, 0.12 * f + hollin); }`,
  })); tubo.renderOrder = 41; g.userData.fuego = [...g.children]; g.add(tubo); g.name = 'llama'; return g;
}
