// Cómo se pinta lo quieto: la ventanilla y el vestíbulo, con la luz ya horneada en cada vértice. Su forma está en taller/sala.mjs.
import * as THREE from 'three';
import { material } from './mundo.js';
import { HUECO, PARED } from './medidas.js';

/** Lo quieto. La luz de cada vértice: lámpara, vestíbulo y lo que no tapa nada. */
const VENTANAL = /* glsl */`
  // un ventanal con arco, el andén detrás, la lluvia que resbala y el tren que pasa
  float hueco(vec2 p, out vec2 q){ float k = clamp(floor(p.x / 4.6 + 0.5), -1.0, 1.0); q = vec2(p.x - k * 4.6, p.y); float a = max(abs(q.x) - 1.55, max(0.9 - q.y, q.y - 3.4)), b = length(vec2(q.x, max(q.y - 3.4, 0.0))) - 1.55; return max(a > b ? min(a, b) : a, max(0.9 - q.y, q.y > 3.4 ? b : abs(q.x) - 1.55)); }
  vec3 fuera(vec2 p, vec2 q){
    float r1 = texture2D(tRuido, vec2(p.x * 0.55, p.y * 0.10 + uT * 0.22)).r, r2 = texture2D(tRuido, vec2(p.x * 1.7 + 0.3, p.y * 0.22 + uT * 0.41)).g, llueve = 1.0 - uSol; vec2 d = p + vec2(0.0, 0.10) * (r1 - 0.5) * llueve;
    vec3 noche = mix(vec3(0.13, 0.20, 0.31), vec3(0.05, 0.085, 0.16), smoothstep(0.9, 4.6, d.y)), tarde = mix(vec3(1.9, 1.05, 0.50), vec3(0.62, 0.80, 1.05), smoothstep(1.2, 4.4, d.y)); vec3 c = mix(noche, tarde, uSol);
    float mon = 1.75 + 0.35 * sin(d.x * 0.7) + 0.2 * sin(d.x * 1.9 + 1.0); c = mix(c, mix(vec3(0.03, 0.05, 0.08), vec3(0.45, 0.36, 0.34), uSol), smoothstep(0.05, -0.05, d.y - mon));
    for (int i = 0; i < 3; i++) { vec2 f = d - vec2(-4.9 + float(i) * 4.7, 3.05); c += vec3(1.0, 0.72, 0.36) * (1.0 - uSol) * (0.05 / (0.06 + dot(f, f)) * 0.30); } // farolas
    float x = d.x - uTren, tren = step(abs(x), 13.0) * step(1.0, d.y) * step(d.y, 2.75), vt = step(abs(fract(x / 1.3) - 0.5), 0.36) * step(1.75, d.y) * step(d.y, 2.45); c = mix(c, mix(vec3(0.16, 0.05, 0.05) + uSol * 0.18, vec3(1.7, 1.15, 0.55), vt), tren);
    c += llueve * (0.10 * smoothstep(0.62, 0.80, r1) + 0.16 * smoothstep(0.66, 0.78, r2)) * vec3(0.55, 0.75, 1.0); return c;
  }`;
export function quieto(g, nombre) {
  const fuera = nombre === 'vestibulo';
  const m = new THREE.Mesh(g, material({ vert: 'attribute vec4 aCol; attribute float aDe; attribute vec3 aLuz; varying vec3 vN, vW, vA; varying vec4 vC; varying float vD; void main(){ vN = normal; vW = position; vC = aCol; vD = aDe; vA = aLuz; gl_Position = projectionMatrix * (viewMatrix * vec4(position, 1.0)); }',
    frag: /* glsl */`varying vec3 vN, vW, vA; varying vec4 vC; varying float vD; ${fuera ? VENTANAL : ''}
      void main(){ vec3 n = normalize(vN), v = normalize(vW - cameraPosition); float de = floor(vD + 0.5); vec3 c = veta(vC.rgb, de, vW, n), luz;
        ${fuera ? /* glsl */`
        if (de > 6.5 && de < 7.5 && n.z > 0.5) { vec2 q; float h = hueco(vW.xy, q), marco = min(abs(abs(q.x) - 0.52), abs(mod(q.y - 0.9, 0.83) - 0.415) * 1.0); if (h < 0.0) { vec3 f = fuera(vW.xy, q); f = mix(vec3(0.05, 0.07, 0.07), f, smoothstep(0.030, 0.045, marco) * smoothstep(0.0, -0.07, h)); gl_FragColor = vec4(revela(f), 1.0); return; } c *= 1.0 - 0.35 * smoothstep(0.16, 0.0, h) * step(0.08, h); }
        if (de > 7.5) { vec2 q = vec2(vW.x - 0.95, vW.y - 2.66); float r = length(q), a = atan(q.x, q.y); float t = abs(fract(a / 6.28318 * 12.0 + 0.5) - 0.5) * r; c = mix(vec3(0.10), c, smoothstep(0.004, 0.010, t + step(r, 0.29) + step(0.345, r)));
          for (int i = 0; i < 2; i++) { float g = i == 0 ? uHora.x : uHora.y, l = i == 0 ? 0.19 : 0.29; vec2 d = vec2(sin(g), cos(g)); float s = dot(q, d), w = abs(q.x * d.y - q.y * d.x); c = mix(c, vec3(0.05), smoothstep(0.016, 0.010, w) * step(-0.05, s) * step(s, l)); } gl_FragColor = vec4(revela(c * (0.55 + 0.35 * uSol)), 1.0); return; }
        float brillo = 0.0; if (de > 5.5 && de < 6.5) { vec2 k = fract(vW.xz / 0.62) - 0.5, m = floor(vW.xz / 0.62); c *= mod(m.x + m.y, 2.0) < 0.5 ? 1.0 : 0.55; c *= 1.0 - 0.3 * smoothstep(0.485, 0.497, max(abs(k.x), abs(k.y))); brillo = 1.0; }
        luz = uHallC * (vA.y * 1.55 + 0.10) + vec3(0.07, 0.06, 0.05) + vec3(1.0, 0.70, 0.40) * (1.0 - uSol) * 0.20 * vA.z + uLampC * vA.x * 0.9;
        if (de > 5.5 && de < 6.5 && uSol > 0.01) { vec2 s = vec2(vW.x - (vW.z + 9.5) * 0.12, 0.0), q; float z = (vW.z + 9.5) / 1.05; float h = hueco(vec2(s.x, z), q), marco = min(abs(abs(q.x) - 0.52), abs(mod(z - 0.9, 0.83) - 0.415)); luz += vec3(2.6, 1.55, 0.72) * uSol * smoothstep(0.05, -0.10, h) * smoothstep(0.02, 0.08, marco); }
        vec3 s = c * luz + espejo(vW, n, v, de, c, vA.z); if (brillo > 0.0) { vec3 r = reflect(v, n); float t = (-9.5 - vW.z) / min(r.z, -0.05); vec3 p = vW + r * t; vec2 q; float h = hueco(p.xy, q), fr = 0.03 + 0.6 * pow(1.0 - max(-v.y, 0.0), 4.0); s += mix(uHallC * 0.25, vec3(1.9, 1.05, 0.5), uSol) * smoothstep(0.25, -0.35, h) * fr; }`
      : /* glsl */`luz = uLampC * vA.x * 2.6 + uHallC * vA.y * 1.5 + vec3(0.105, 0.088, 0.075) * vA.z + vec3(0.15, 0.105, 0.07) * (0.45 + 0.55 * vA.z); vec3 cp = uCopa - vW; float e2 = dot(cp, cp); luz += vec3(1.05, 0.98, 0.80) * uVerano * vA.z * (0.3 + 0.7 * max(dot(n, cp / sqrt(e2)), 0.0)) * 0.6 / (0.35 + e2);
        vec3 s = c * luz + espejo(vW, n, v, de, c, vA.z * (0.35 + 0.65 * vA.x)) + c * vC.a * mix(1.0, 0.6, uSol);`}
        gl_FragColor = vec4(revela(s), 1.0); }` })); m.name = nombre; m.matrixAutoUpdate = false; if (fuera) m.renderOrder = 5; return m;
}
/** El rótulo del cristal, visto desde dentro: al revés. */
export function rotulo() {
  const c = Object.assign(document.createElement('canvas'), { width: 1024, height: 128 }), x = c.getContext('2d'); x.translate(1024, 0); x.scale(-1, 1); x.font = '700 92px "Barlow Condensed", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.letterSpacing = '14px'; x.fillStyle = '#fff'; x.fillText('OBJETOS PERDIDOS', 512, 68);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; const m = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.105), material({ transparent: true, depthWrite: false, propios: { tR: { value: t } }, vert: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', frag: 'uniform sampler2D tR; varying vec2 vU; void main(){ float a = texture2D(tR, vU).a; gl_FragColor = vec4(revela(vec3(0.80, 0.56, 0.20) * (0.75 + 0.5 * uSol)), a * 0.92); }' })); m.position.set(0, HUECO.y1 - 0.09, PARED - 0.02); m.name = 'rotulo'; m.renderOrder = 6; return m;
}
