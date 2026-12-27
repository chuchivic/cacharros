// Los circuitos del móvil: una ciudad de noche. Las pistas de cobre son las calles; los chips, los edificios.
import * as THREE from 'three';
import { material, malla, cinta, NEON, PALETA } from './mundo.js';
import { Obra, solido, serie, pose, cubo } from './obra.js';
import { Rotulos } from './pintura.js';
import { eje, centro, CRUCES, separa, PORTICOS, RAMA, MUROS, ALTURA_MOVIL as Y0, azar } from './ruta.js';

const S0 = 400, C = CRUCES[0], FINAL = MUROS[0], SUELO = Y0 - 0.55;
/** Metros que ocupa el camino a cada lado del centro: donde hay cruce, más. */
export const hueco = (c, s) => (s > c.s0 && s < c.s1 ? separa(c, s) : 0);
/** Edificios de cristal negro con los cantos encendidos y plantas iluminadas: chips aquí, casas en los tejados. aTinte.w: semilla. */
export const edificio = ({ planta = 1.5, ventana = 0, luces = 0.5 } = {}) => solido({ tinte: true, borde: 0.25, cabeza: 'varying vec3 vE;', cabezaF: 'varying vec3 vE;', antes: 'vE = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));',
  luzDe: /* glsl */`vec3 m = vL * vE, a = vE * 0.5 - abs(m); vec3 T = base; base = vec3(0.020, 0.014, 0.045); float d = abs(n.y) > 0.5 ? min(a.x, a.z) : a.y, w = max(0.10, fwidth(d) * 0.9); // el canto de arriba, encendido
    float canto = smoothstep(w * 1.6, w * 0.5, d) * step(-0.1, m.y) + 0.35 * exp(-d * 0.9) * step(0.0, m.y); canto *= 1.0 - 0.8 * smoothstep(42.0, 16.0, length(vW - cameraPosition)) * (1.0 - calma(28.0)); suma = T * canto * 1.7; if (abs(n.y) < 0.5) { float u = abs(n.x) > 0.5 ? m.z : m.x, p = (m.y + vE.y * 0.5) / ${planta.toFixed(2)}, k = floor(p), f = fract(p), h = h11(k + vQ * 97.0); float fila = smoothstep(0.24, 0.32, f) * smoothstep(0.66, 0.58, f) * step(${(1 - luces).toFixed(2)}, h);
      float lado = step(0.5, abs(n.x)), tramo = veta(vec2(h * 47.0 + vQ * 330.0 + k * 6.0, u), 0.021).r; ${ventana ? `float q = u / ${ventana.toFixed(2)}, hv = h21(vec2(floor(q) + vQ * 31.0, k)), ve = smoothstep(0.16, 0.24, fract(q)) * smoothstep(0.84, 0.76, fract(q)) * step(0.52, hv), nit = clamp(1.6 - fwidth(q) * 2.4, 0.0, 1.0) * mix(1.0, calma(${ventana.toFixed(2)}), lado); float luzV = mix(0.34, ve, nit); suma += mix(vec3(1.0, 0.55, 0.16), T, step(0.72, h)) * fila * luzV * 0.95;` : 'suma += T * fila * smoothstep(0.38, 0.62, tramo) * 0.75;'} }` });

export class Circuito {
  constructor(lamina) {
    this.grupo = new THREE.Group(); const z = (s) => S0 - s, R = (k) => azar(k + 77);
    // suelo: sigue al camino, así que todas las pistas tuercen con él
    this.grupo.add(malla(cinta((s) => ({ x: centro(s).x, y: SUELO }), 6, FINAL + 4, 5, 150, S0, 2), material({ vert: 'varying vec2 vU; varying vec3 vW; void main(){ vU = vec2(uv.x * 150.0, uv.y); vec4 q = modelMatrix * vec4(position, 1.0); vW = q.xyz; gl_Position = projectionMatrix * viewMatrix * q; }',
      frag: /* glsl */`varying vec2 vU; varying vec3 vW; vec3 pistas(float x, float ancho, float sem, float cuales){ float k = floor(x / ancho), f = (fract(x / ancho) - 0.5) * ancho, h = h11(k + sem); if (h > cuales) return vec3(0.0); float a = abs(f), w = 0.05 + 0.10 * h11(k * 3.1 + sem), p = fwidth(x); vec3 c = neon(h11(k * 7.7 + sem)); float corre = smoothstep(0.50, 0.66, texture2D(tRuido, vec2(k * 0.137 + sem, vU.y * 0.0016 + uT * 0.03 * h11(k + 9.0))).r);
          return c * (smoothstep(w + p, w, a) * min(1.0, w * 2.0 / p) * (0.22 + 1.5 * corre) + exp(-a * 2.6) * (0.05 + 0.30 * corre)); }
        void main(){ float x = vU.x, r0 = smoothstep(${(C.s0 - 20).toFixed(1)}, ${(C.s0 + 12).toFixed(1)}, vU.y) * smoothstep(${(C.s1 + 20).toFixed(1)}, ${(C.s1 - 12).toFixed(1)}, vU.y), quieta = 1.0 - 0.88 * r0; // en el cruce te sales de tu carril: las pistas de al lado se apagan, o pasarían como destellos
          vec3 c = vec3(0.003, 0.002, 0.010) + vec3(0.002, 0.010, 0.014) * texture2D(tRuido, vec2(x * 0.02, vU.y * 0.002)).r; c += quieta * pistas(x, 1.9, 3.0, 0.62) * 0.9 + quieta * pistas(x + 0.6, 0.63, 17.0, 0.30) * 0.35 * smoothstep(60.0, 20.0, length(vW - cameraPosition));
          vec3 v = normalize(cameraPosition - vW); c += (uLA * smoothstep(0.0, -40.0, x) + uLB * smoothstep(0.0, 40.0, x)) * 0.10 * pow(1.0 - max(v.y, 0.0), 9.0); gl_FragColor = vec4(revela(bruma(c, vW)), 1.0); }` }), 'placa', 6));
    // tu pista, y las dos ramas
    const via = material({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, vert: 'varying vec2 vU; varying vec3 vW; void main(){ vU = uv; vec4 q = modelMatrix * vec4(position, 1.0); vW = q.xyz; gl_Position = projectionMatrix * viewMatrix * q; }', frag: 'varying vec2 vU; varying vec3 vW; void main(){ float a = abs(vU.x) * 2.4, p = fwidth(vU.x) * 2.4, l = smoothstep(0.10 + p, 0.10, abs(a - 1.0)), h = exp(-abs(a - 1.0) * 4.0) * 0.35; float v = veta(vec2(vU.x * 0.6, vU.y - uT * 60.0), 0.12).g; vec3 c = mix(uMio, vec3(1.0), 0.25) * (l * 1.3 + h) + uMio * smoothstep(1.0, 0.0, a) * smoothstep(0.45, 0.8, v) * 0.7; gl_FragColor = vec4(c * exp(-length(vW - cameraPosition) * uNieb * 0.9), 1.0); }' });
    this.grupo.add(malla(cinta((s) => ({ x: centro(s).x, y: SUELO + 0.05 }), 40, C.s0 + 4, 2.5, 2.4, S0), via, 'tu pista', 110), malla(cinta((s) => ({ x: centro(s).x, y: SUELO + 0.05 }), C.s1 - 4, FINAL, 2.5, 2.4, S0), via, 'tu pista', 110)); for (const l of [-1, 1]) this.grupo.add(malla(cinta((s) => ({ x: centro(s).x + l * separa(C, s), y: SUELO + 0.05 }), C.s0 + 4, C.s1 - 4, 2.5, 2.4, S0), via, 'rama', 110));
    // edificios: tres filas por lado, y una isla en medio del cruce
    const L = [], pon = (x, s, w, h, l, k) => L.push({ m: pose([x, SUELO + h / 2, z(s)], [0, 0, 0], [w, h, l]), tinte: PALETA[Math.floor(R(k) * PALETA.length)], w: R(k + 5) }); let k = 0;
    for (const l of [-1, 1]) for (const [cerca, paso, wa, wb, ha, hb, la, lb] of [[8.6, 37, 7, 13, 2.5, 9, 22, 31], [26, 34, 10, 18, 8, 24, 16, 28], [50, 40, 14, 26, 16, 46, 18, 32], [86, 48, 20, 34, 26, 74, 20, 34]]) for (let s = 60 + (l > 0 ? paso / 2 : 0); s < FINAL - 26; s += paso) { k += 9; const w = wa + (wb - wa) * R(k), h = ha + (hb - ha) * R(k + 1) ** 1.6, la_ = la + (lb - la) * R(k + 2); let g = 0; for (const q of [-0.5, 0, 0.5]) { const sq = s + q * la_; g = Math.max(g, l * (centro(sq).x - centro(s).x) + hueco(C, sq)); } if (cerca < 10 && s > C.s0 - 20 && s < C.s1 && R(k + 3) < 0.15) continue; pon(centro(s).x + l * (cerca + g + w / 2), s, w, h, la_, k); }
    for (let s = C.p0 - 6; s < C.p1 + 10; s += 34) { const a = separa(C, s) - 6.5; if (a > 2) pon(centro(s).x, s, a * 1.5, 7 + 16 * R(s), 30, s | 0); }
    this.grupo.add(serie(cubo(), edificio({ planta: 1.35 }), L, 'chips'));
    // condensadores, bobinas y pórticos
    const o = new Obra(), T = new Rotulos(lamina), rot = (t, c, op) => lamina.rotulo(t, c, op);
    for (let i = 0; i < 26; i++) { const s = 80 + i * 25, l = i % 2 ? 1 : -1; if (s > C.s0 - 10 && s < C.s1 + 5) continue; const c = centro(s).x + l * 6.6, a = 1.1 + 0.9 * R(i), q = PALETA[i % PALETA.length]; o.tubo(1.0, 1.0, a * 2, { en: [c, SUELO + a, z(s)], color: 0x241640 }, 20).tubo(0.92, 0.92, 0.05, { en: [c, SUELO + a * 2 + 0.03, z(s)], color: q, emite: 0.8 }, 20); }
    PORTICOS.forEach((s, i) => { const c = eje(s).x, q = PALETA[(i * 3 + 1) % PALETA.length]; o.hilo([[c - 6.2, SUELO, z(s)], [c - 6.2, SUELO + 5.6, z(s)], [c - 4.2, SUELO + 7.4, z(s)], [c + 4.2, SUELO + 7.4, z(s)], [c + 6.2, SUELO + 5.6, z(s)], [c + 6.2, SUELO, z(s)]], 0.13, { color: q, emite: 1 }, { seg: 44, lados: 6, tension: 0.15 }); });
    // cada rama tiene lo suyo
    RAMA.bateria.forEach((s) => { const c = centro(s).x - separa(C, s); o.aro(5.6, 0.42, { en: [c, SUELO + 2.2, z(s)], color: NEON.ambar, emite: 0.7 }, 44, 8); });
    { const s = (C.p0 + C.p1) / 2 + 8, c = centro(s).x - separa(C, s) - 15; for (const [i, a] of [-22, 6].entries()) { o.tubo(6, 6, 24, { en: [c, SUELO + 6, z(s) - a], giro: [Math.PI / 2, 0, 0], color: 0x1c2a3a }, 32).tubo(6.08, 6.08, 5, { en: [c, SUELO + 6, z(s) - a + 9.4], giro: [Math.PI / 2, 0, 0], color: i ? NEON.lima : NEON.coral, emite: 0.6 }, 32).tubo(2, 2, 2, { en: [c, SUELO + 6, z(s) - a - 13], giro: [Math.PI / 2, 0, 0], color: 0xc0c8d8 }, 20); } T.pon(rot('2 %', NEON.coral, { px: 80 }), [c + 5, SUELO + 15, z(s) - 6], 5, 0.5); }
    RAMA.galeria.forEach((s, i) => { const c = centro(s).x + separa(C, s); o.aro(5.2, 0.18, { en: [c, SUELO + 2.6, z(s)], color: PALETA[(i + 5) % 8], emite: 0.3 }, 48, 8); });
    for (let i = 0; i < 3; i++) { const s = C.p0 + 4 + i * 34, c = centro(s).x + separa(C, s), g = 'gato' + (1 + (i * 2 + 1) % 4); T.pon(g, [c + 10.5, SUELO + 6.2, z(s)], 8, -0.62); o.blanda(8.6, 8.6, 0.3, 0.14, { en: [c + 10.55, SUELO + 6.2, z(s) - 0.25], giro: [0, -0.62, 0], color: PALETA[(i * 3) % 8], emite: 0.16 }, 2); }
    // rótulos
    const F = [[70, -1, 'MEMORIA', NEON.cian], [112, 1, 'NO TOCAR', NEON.coral], [160, -1, 'AQUÍ SE\nCALIENTA', NEON.ambar], [215, 1, 'RELOJ', NEON.lima], [262, -1, 'VIBRADOR', NEON.rosa], [FINAL - 130, 1, 'ANTENA', NEON.cian], [FINAL - 100, -1, 'SIN CABLE', NEON.violeta]]; for (const [s, l, t, q] of F) T.pon(rot(t, q), [centro(s).x + l * 10, SUELO + 9.6, z(s)], t.includes('\n') ? 5 : 3.2, -l * 0.35);
    { const s = C.s0 + 32, c = centro(s).x; T.pon(rot('‹ BATERÍA', NEON.lima, { px: 76 }), [c - 6.2, SUELO + 9.4, z(s)], 3.2, 0.12).pon(rot('GALERÍA ›', NEON.rosa, { px: 76 }), [c + 6.2, SUELO + 9.4, z(s)], 3.2, -0.12); o.barra([c, SUELO, z(s) - 0.4], [c, SUELO + 10.5, z(s) - 0.4], 0.14, { color: 0x6a5a9a, emite: 0.05 }); }
    // la pared del móvil, con la rendija por la que se sale
    { const s = FINAL, c = eje(s), y = c.y + 1.1, W = 160, a = 7.5, b = 5; for (const l of [-1, 1]) o.caja(W, 90, 3, { en: [c.x + l * (W / 2 + a), y, z(s) - 1.5], color: 0x241a3c }).caja(a * 2, 60, 3, { en: [c.x, y + l * (30 + b), z(s) - 1.5], color: 0x241a3c }); for (const [r, q] of [[0, NEON.cian], [0.8, NEON.rosa]]) o.hilo([[c.x - a - r, y - b - r, z(s)], [c.x + a + r, y - b - r, z(s)], [c.x + a + r, y + b + r, z(s)], [c.x - a - r, y + b + r, z(s)]], 0.16, { color: q, emite: 1 }, { cerrado: true, seg: 80, tension: 0.08 }); }
    this.grupo.add(malla(o.geometria(), solido({}), 'pórticos', 4), T.malla('rótulos')); this.grupo.children.at(-1).renderOrder = 4;
  }
  actualiza(v) { const ve = v.y < 0.3 && v.s > 6 && v.s < FINAL + 2; this.grupo.visible = ve; if (ve) this.grupo.position.set(-v.x, -v.y, v.s - S0); }
}
