// La ciudad: todas las cajas del plano en una sola llamada, con las ventanas pintadas en el sombreador; y el suelo.
// Las ventanas que pasan más de tres veces por segundo se convierten en rayas de luz (borra), a lo largo al volar y a lo alto al subir.
import * as THREE from 'three';
import { material } from './mundo.js';
import { CAJAS, TORRE, RASCA, BANDA, CERDITO } from './plano.js';

const FACHADA = /* glsl */`
vec3 calido(float a){ return a < 0.62 ? vec3(1.0, 0.36, 0.06) : a < 0.84 ? vec3(1.0, 0.56, 0.20) : a < 0.92 ? vec3(0.10, 0.30, 1.0) : vec3(1.0, 0.12, 0.12); }
// m: metros a lo ancho y a lo alto; mov: a cuantos m/s corre cada uno
vec3 fachada(vec2 m, vec3 base, vec3 w, vec3 n, float s, float tipo, vec2 mov, float alto){
  float an = tipo == 2.0 ? 2.4 : tipo == 3.0 ? 3.1 : mix(2.9, 3.9, fract(s * 13.7)), pi = 3.6, enc = encendido(w), l = length(w - cameraPosition), cerca = smoothstep(95.0, 30.0, l); vec3 L = luz(w, n, enc);
  vec2 u = vec2(m.x / an, m.y / pi), c = floor(u), f = fract(u), a = fwidth(u) + 0.0001, hu = tipo == 2.0 ? vec2(0.45, 0.40) : tipo == 0.0 ? vec2(0.30, 0.26) : vec2(0.20, 0.35);
  float suave = clamp(max(a.x, a.y) * 1.5 - 0.35, 0.0, 1.0), kx = max(borra(mov.x, an) * cerca, suave), ky = max(borra(mov.y, pi) * cerca, suave * 0.6), bajo = step(u.y, 1.0) * step(tipo, 1.5);
  vec2 q = clamp((hu - abs(f - 0.5)) / a + 0.5, 0.0, 1.0); q.x = mix(q.x, 2.0 * hu.x, kx); q.y = mix(q.y, 2.0 * hu.y, ky);
  // que ventanas hay encendidas: sueltas de cerca; en rayas largas cuando se difuminan (el ruido se lee mas borroso: su detalle fino, a 40 m/s, late)
  float az = h21(c + s * 91.0), si = smoothstep(0.42, 0.44, az), r = texture2D(tRuido, vec2(m.x * 0.0045 + s * 7.0, c.y * 0.131 + s * 3.0), 4.5 * kx).r, rv = texture2D(tRuido, vec2(c.x * 0.173 + s, m.y * 0.0016 + s * 5.0), 5.0 * ky).r;
  si = mix(si, smoothstep(0.40, 0.66, r) * 0.9, kx); si = mix(si, smoothstep(0.36, 0.76, rv) * 0.9, ky); vec3 col = mix(calido(fract(az * 17.0)), mix(vec3(1.0, 0.26, 0.04), vec3(1.0, 0.50, 0.14), smoothstep(0.35, 0.65, r)), max(kx, ky)); if (tipo == 2.0) col = mix(vec3(0.04, 0.30, 1.0), mix(vec3(0.10, 0.75, 0.95), vec3(1.0, 0.42, 0.10), step(0.62, fract(c.x * 0.381 + s))), step(0.55, fract(c.x * 0.618))); if (tipo == 2.0) col = mix(col, mix(vec3(0.08, 0.40, 0.95), mix(vec3(0.75, 0.16, 0.80), vec3(1.0, 0.50, 0.12), smoothstep(0.5, 0.95, m.y / alto)), smoothstep(0.15, 0.6, m.y / alto)), kx); si = mix(si, 0.12 + 0.75 * smoothstep(0.34, 0.66, texture2D(tRuido, vec2(s, m.y * 0.0022), 5.0).g), kx * ky); // al subir, el color dice por donde se va
  float dentro = mix(0.55 + 0.75 * smoothstep(0.5 - hu.y, 0.5 + hu.y, f.y), 1.0, max(ky, suave)); // la lampara, arriba
  float cruz = 1.0 - 0.75 * (1.0 - max(kx, ky)) * step(tipo, 1.5) * smoothstep(0.022 + a.x, 0.022, abs(f.x - 0.5)); // el marco de la ventana
  float viva = mix(0.055, 1.0, enc); vec3 vidrio = vec3(0.010, 0.014, 0.030) + cielo(reflect(normalize(w - cameraPosition), n)) * 0.35 + col * si * dentro * cruz * viva * (tipo == 2.0 ? 0.60 : 1.05);
  vec3 pared = base * L * 0.85; float marco = (1.0 - max(kx, ky)) * step(max(abs(f.x - 0.5) - hu.x, abs(f.y - 0.5) - hu.y), 0.035) * step(0.5, tipo) * step(tipo, 1.5); pared = mix(pared, L * 0.75, marco * 0.7);
  pared *= 1.0 - 0.45 * (1.0 - ky) * smoothstep(0.035 + a.y, 0.035, abs(f.y - 0.02)) * (1.0 - suave) + 0.10 * (texture2D(tRuido, m * vec2(0.02, 0.09)).g - 0.5); pared += base * FAROL * 0.10 * enc * (1.0 - ky) * smoothstep(0.35, 0.0, f.y); // cornisas, y luz que sube de cada planta
  vec3 r_ = mix(pared, vidrio, q.x * q.y);
  if (bajo > 0.5) { float g = m.x / 7.0, e = h21(vec2(floor(g), s * 31.0)), kb = borra(mov.x, 7.0) * cerca, z = texture2D(tRuido, vec2(m.x * 0.004 + s, 0.4)).b; vec3 t = e < 0.3 ? vec3(1.0, 0.55, 0.22) : e < 0.55 ? vec3(0.30, 0.85, 0.75) : e < 0.8 ? vec3(1.0, 0.85, 0.62) : vec3(1.0, 0.25, 0.40); t = mix(t, mix(vec3(1.0, 0.6, 0.35), vec3(0.8, 0.55, 0.75), z), kb); // tiendas
    float hueco = mix(smoothstep(0.42, 0.40, abs(fract(g) - 0.5)), 0.8, kb) * smoothstep(0.10, 0.13, f.y) * smoothstep(0.80, 0.77, f.y); r_ = mix(base * L * 0.6, t * mix(0.04, 0.55, enc) * (0.5 + 0.6 * f.y), hueco); }
  if (tipo == 2.0) { float b = fract(m.y / ${BANDA.toFixed(1)}), k = smoothstep(0.030, 0.018, b); r_ += vec3(0.25, 0.70, 1.0) * k * 1.6 * enc * step(8.0, m.y); r_ += vec3(1.0, 0.75, 0.3) * smoothstep(1.4, 0.6, alto - m.y) * enc; }
  else if (tipo > 0.5) r_ = mix(r_, base * L * 1.15, step(alto - 0.7, m.y));
  return r_;
}`;

export function ciudad() { const G = new THREE.Group(), C = [-1e9, 150, 420, 800, 1150, 1e9]; for (let i = 0; i < 5; i++) G.add(trozo(CAJAS.filter((b) => (b.d0 + b.d1) / 2 >= C[i] && (b.d0 + b.d1) / 2 < C[i + 1]), i)); return G; }
function trozo(L, k) {
  const g = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0); g.setIndex([...g.index.array].filter((_, i) => Math.floor(i / 6) !== 3)); // sin la cara de abajo
  const M = new THREE.InstancedMesh(g, null, L.length), t = new Float32Array(L.length * 4), D = new Float32Array(L.length * 4), m = new THREE.Matrix4(), c = new THREE.Color();
  L.forEach((b, i) => { const w = b.x1 - b.x0, l = b.d1 - b.d0, h = b.h - b.y0; M.setMatrixAt(i, m.makeScale(w, h, l).setPosition((b.x0 + b.x1) / 2, b.y0, -(b.d0 + b.d1) / 2)); c.set(b.tinte); t.set([c.r, c.g, c.b, b.s], i * 4); D.set([w, b.h, l, b.tipo], i * 4); });
  g.setAttribute('aTinte', new THREE.InstancedBufferAttribute(t, 4)); g.setAttribute('aMed', new THREE.InstancedBufferAttribute(D, 4));
  M.material = material({
    vert: /* glsl */`attribute vec4 aTinte, aMed; varying vec3 vW; varying vec2 vL; flat varying vec3 vN; flat varying vec4 vC, vM;
      void main(){ vec4 q = instanceMatrix * vec4(position, 1.0); vW = q.xyz; vL = position.xz * aMed.xz; vM = aMed; vN = normal; vC = aTinte; gl_Position = projectionMatrix * (viewMatrix * q); }`,
    frag: FACHADA + /* glsl */`varying vec3 vW; varying vec2 vL; flat varying vec3 vN; flat varying vec4 vC, vM;
      void main(){ vec3 c;
        if (vN.y > 0.5) { vec2 q = vL, m = vM.xz * 0.5 - abs(q); float borde = min(m.x, m.y); vec2 k = floor(q / 5.0), f = fract(q / 5.0) - 0.5; float h = h21(k + vC.w * 57.0), caja = step(0.70, h) * step(max(abs(f.x), abs(f.y)), 0.25) * step(3.0, borde), claro = step(0.93, h) * smoothstep(0.24, 0.10, length(f)); vec3 L = luz(vW, vec3(0.0, 1.0, 0.0), 0.0) * 1.25;
          c = mix(mix(vec3(0.34, 0.24, 0.22), vC.rgb * 0.6, 0.3), vec3(0.50, 0.52, 0.58), caja) * (0.85 + 0.3 * texture2D(tRuido, q * 0.05).r) * L + vec3(1.0, 0.70, 0.35) * claro * 0.8 * encendido(vW); c = mix(c, vC.rgb * L * 1.3, step(borde, 0.5)); }
        else { bool lado = abs(vN.x) > 0.5; vec2 m = vec2(lado ? vL.y + vM.z * 0.5 : vL.x + vM.x * 0.5, vW.y); c = fachada(m, vC.rgb, vW, vN, vC.w, vM.w, vec2(lado ? uMov.x : 0.0, abs(uMov.y)), vM.y); }
        gl_FragColor = vec4(revela(bruma(c, cameraPosition, vW)), 1.0); }` });
  M.computeBoundingSphere(); M.name = 'ciudad' + k; M.renderOrder = 20; return M;
}

/** Suelo: asfalto mojado, con calles de luz que se ven desde arriba. */
export function suelo() {
  const g = new THREE.PlaneGeometry(9000, 9000).rotateX(-Math.PI / 2), m = new THREE.Mesh(g, material({
    vert: `varying vec3 vW; void main(){ vW = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * (viewMatrix * vec4(vW, 1.0)); }`,
    frag: /* glsl */`varying vec3 vW; void main(){ vec2 p = vW.xz; float l = length(vW - cameraPosition), enc = encendido(vW), lejos = smoothstep(60.0, 220.0, l); vec2 q = p / 37.0, f = abs(fract(q + 0.5) - 0.5) * 37.0, w = vec2(fwidth(p.x), fwidth(p.y)); float r = max(f.x, f.y), calle = smoothstep(15.0, 17.5, r);
      float n = texture2D(tRuido, p * vec2(0.021, 0.006), 4.5 * borra(uMov.x, 12.0) * (1.0 - lejos)).r, mojado = smoothstep(0.40, 0.75, n); vec3 c = vec3(0.075, 0.075, 0.095) * luz(vW, vec3(0.0, 1.0, 0.0), enc) * (0.7 + 0.8 * n) * 3.0; c += FAROL * mojado * 0.14 * enc * (1.0 - lejos);
      vec2 g = (p - vec2(${CERDITO.x.toFixed(1)}, ${(-CERDITO.d).toFixed(1)})) / ${CERDITO.talla.toFixed(1)}; float ruedo = smoothstep(2.35, 1.95, length(g * vec2(1.0, 1.28))), sombra = smoothstep(1.75, 0.75, length((g - vec2(0.05, -0.12)) * vec2(1.0, 0.92))); c = mix(c, vec3(0.30, 0.215, 0.175) * (0.30 + 0.70 * enc) * (0.85 + 0.3 * n), ruedo * (0.15 + 0.85 * enc)) * (1.0 - 0.72 * sombra); // la plaza del cerdito, y su sombra
      float hilo = (1.0 - ruedo) * calle * (0.5 + 0.9 * texture2D(tRuido, p * 0.031).b); c += FAROL * hilo * lejos * 0.60 * enc; // de lejos, cada calle es un hilo de farolas
      gl_FragColor = vec4(revela(bruma(c, cameraPosition, vW)), 1.0); }` }));
  m.frustumCulled = false; m.renderOrder = 30; m.name = 'suelo'; return m;
}
