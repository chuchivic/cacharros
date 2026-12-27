// Por fuera: los tejados y la torre de la ida, y a la vuelta el satélite, la Tierra de noche y otra vez los mismos tejados.
import * as THREE from 'three';
import { material, malla, cinta, NEON, PALETA } from './mundo.js';
import { Obra, solido, serie, pose, cubo } from './obra.js';
import { Rotulos } from './pintura.js';
import { edificio } from './circuito.js';
import { eje, centro, ONDAS, SUBIDA, MUROS, SATELITES, Z, azar, acota, suave } from './ruta.js';

const CALLE = -44;
/** Una ciudad entre dos metros del recorrido, siempre por debajo del camino. */
function ciudad(s0, s1, S0, sem, lamina, techo) {
  const G = new THREE.Group(), R = (k) => azar(k + sem), L = [], o = new Obra(), T = new Rotulos(lamina), z = (s) => S0 - s, NOM = [['HOSTAL', NEON.rosa], ['CHURROS', NEON.ambar], ['ABIERTO', NEON.lima], ['BINGO', NEON.coral], ['CINE', NEON.cian], ['SE ALQUILA', NEON.violeta]]; let n = 0, k = 0;
  for (let i = -9; i <= 9; i++) for (let s = s0; s < s1; s += 30) { k += 11; const x = centro(s0).x + i * 27 + 8 * (R(k) - 0.5), w = 15 + 9 * R(k + 1), l = 17 + 9 * R(k + 2), t = techo(s), cerca = Math.abs(x - eje(s).x) < 34; let alto = 16 + 30 * R(k + 3) ** 1.3 + (Math.abs(i) > 4 ? 26 * R(k + 4) : 0); if (cerca) alto = Math.min(alto, t - CALLE - 9); if (alto < 5) continue;
    L.push({ m: pose([x, CALLE + alto / 2, z(s)], [0, 0, 0], [w, alto, l]), tinte: PALETA[Math.floor(R(k + 5) * 8)], w: R(k + 6) }); const y = CALLE + alto; if (Math.abs(i) > 4) continue; const q = R(k + 7);
    if (q < 0.34) { o.barra([x, y, z(s)], [x, y + 6, z(s)], 0.12, { color: 0x8a80b0 }, 3); for (const [h, a] of [[5.6, 1.5], [4.8, 2.0], [4.0, 2.5]]) o.barra([x - a, y + h, z(s)], [x + a, y + h, z(s)], 0.08, { color: 0x8a80b0 }, 3); o.bola(0.22, { en: [x, y + 6.1, z(s)], color: 0xff3020, emite: 1 }, 4); }
    else if (q < 0.5) { o.tubo(2, 2, 3.2, { en: [x + 3, y + 2.6, z(s) + 2], color: 0x4a3a70 }, 14).pon(new THREE.ConeGeometry(2.3, 1.4, 14), { en: [x + 3, y + 4.9, z(s) + 2], color: 0x6a4a90 }); }
    else if (q < 0.68 && Math.abs(i) < 4 && n < 14) { const [t, c] = NOM[n++ % NOM.length]; T.pon(lamina.rotulo(t, c), [x, y + 2.6, z(s) + l / 2 - 1], 4, -Math.sign(i || 1) * 0.12); o.caja(0.2, 1.2, 0.2, { en: [x, y + 0.5, z(s) + l / 2 - 1.2], color: 0x8a80b0 }); }
    else if (q < 0.76) { for (const a of [-4, 4]) o.barra([x + a, y, z(s)], [x + a, y + 2.4, z(s)], 0.08, { color: 0x8a80b0 }, 4); o.barra([x - 4, y + 2.3, z(s)], [x + 4, y + 2.3, z(s)], 0.04, { color: 0x8a80b0 }, 4); for (let j = 0; j < 4; j++) o.caja(1.2, 1.5, 0.05, { en: [x - 3 + j * 2, y + 1.5, z(s)], color: PALETA[(k + j) % 8] }); } } // ropa tendida
  const g = cinta((s) => ({ x: centro(s0).x, y: CALLE }), s0 - 60, s1 + 60, 200, 420, S0); G.add(serie(cubo(), edificio({ planta: 3.1, ventana: 2.6, luces: 0.72 }), L, 'casas'), malla(o.geometria(), solido({}), 'azoteas', 4), T.malla('neones'), malla(g, material({ vert: 'varying vec3 vP, vW; void main(){ vP = position; vec4 q = modelMatrix * vec4(position, 1.0); vW = q.xyz; gl_Position = projectionMatrix * viewMatrix * q; }', frag: 'varying vec3 vP, vW; void main(){ float n = texture2D(tRuido, vP.xz * 0.004).g; vec3 c = vec3(1.0, 0.34, 0.08) * 0.10 * smoothstep(0.35, 0.7, n) + vec3(0.02, 0.01, 0.05); gl_FragColor = vec4(revela(bruma(c, vW)), 1.0); }' }), 'calles', 7)); return { G, o, L };
}

export class Aire {
  constructor(lamina) {
    this.grupo = new THREE.Group(); const S0 = (Z.aire + Z.fibra) / 2; this.S0 = S0; const z = (s) => S0 - s; const c = ciudad(Z.aire + 26, Z.fibra + 170, S0, 10, lamina, (s) => Math.min(eje(s).y, eje(s - 14).y, eje(s + 14).y, s > Z.fibra - 60 ? -2 : 99)); this.grupo.add(c.G);
    { // la torre: se entra por el aro de su base, que es la boca del cable
      const o = new Obra(), s = Z.fibra - 6, p = eje(s), x = p.x, y = CALLE, A = 118, n = 9, E = { color: 0xd83a5a, emite: 0.12 }; const w = (h) => 15 - 12.5 * Math.min(1, h / A) ** 0.6; for (let i = 0; i < n; i++) { const a = A * i / n, b = A * (i + 1) / n, wa = w(a), wb = w(b), Q = [[1, 1], [-1, 1], [-1, -1], [1, -1]]; Q.forEach(([u, v], j) => { const [u2, v2] = Q[(j + 1) % 4]; o.barra([x + u * wa, y + a, z(s) + v * wa - 14], [x + u * wb, y + b, z(s) + v * wb - 14], 0.42, E, 6); if (a > 64) o.barra([x + u * wa, y + a, z(s) + v * wa - 14], [x + u2 * wb, y + b, z(s) + v2 * wb - 14], 0.24, { color: 0xa07a98, emite: 0 }, 5); o.barra([x + u * wb, y + b, z(s) + v * wb - 14], [x + u2 * wb, y + b, z(s) + v2 * wb - 14], 0.24, b > 70 || b < 15 ? E : { color: 0x100818 }, 5); }); }
      o.bola(1.4, { en: [x, y + A + 2, z(s) - 14], color: 0xff2010, emite: 1.2 }, 12); for (const [h, l] of [[88, 1], [80, -1], [98, -1]]) { const g = new THREE.SphereGeometry(5, 20, 8, 0, 6.2832, 0, 0.9); o.pon(g, { en: [x + l * 5, y + h, z(s) - 14], giro: [-Math.PI / 2 + 0.2, 0, l * 0.3], color: 0xd8d0f0 }); }
      const q = eje(Z.fibra); for (const [r, k, col] of [[9.2, 0.6, NEON.cian], [11.6, 0.9, 0x5a2a7a]]) o.aro(r, k, { en: [q.x, q.y + 1.1, z(Z.fibra) + 1.5], color: col, emite: r < 10 ? 0.35 : 0 }, 64, 10); this.grupo.add(malla(o.geometria(), solido({}), 'torre', 4)); }
    { // las ondas: aros que salen de la torre
      const g = new THREE.TorusGeometry(1, 0.012, 6, 72), o = new Obra(); o.pon(g, { color: 0xffffff, emite: 1 }); this.grupo.add(this.ondas = serie(o.geometria(), solido({ tinte: true, borde: 0, sinBruma: false }), ONDAS.map((s, i) => { const p = eje(s), r = 9 + 5 * suave(0, 1, 1 - i / ONDAS.length) + i * 0.4; return { m: pose([p.x, p.y + 1.1, z(s)], [0, 0, 0], [r, r, r]), tinte: PALETA[(i * 2) % 8] }; }), 'ondas')); }
    // la vuelta
    this.casa = new THREE.Group(); const S1 = Z.casa + 60; this.S1 = S1; const d = ciudad(Z.casa - 330, MUROS[3] + 40, S1, 400, lamina, (s) => Math.min(eje(s).y, eje(s + 24).y) - 2); this.casa.add(d.G);
    { // la casa: una pared con una ventana encendida, y dos cabezas en un sofá
      const o = new Obra(), s = MUROS[3], p = eje(s), y = p.y + 1.1, zz = S1 - s, W = 46, a = 6.5, b = 5; for (const l of [-1, 1]) o.caja(W, 120, 3, { en: [p.x + l * (W / 2 + a), y + 5, zz - 1.5], color: 0x1c0e34 }).caja(a * 2, 50, 3, { en: [p.x, y + l * (25 + b), zz - 1.5], color: 0x1c0e34 }).caja(0.5, b * 2, 0.6, { en: [p.x + l * a, y, zz], color: 0xffc070, emite: 0.5 }).caja(a * 2, 0.5, 0.6, { en: [p.x, y + l * b, zz], color: 0xffc070, emite: 0.5 }); for (let i = -3; i <= 4; i++) for (const m of [-2, -1, 1, 2]) { const q = azar(i * 9 + m), en = [p.x + m * 15, y + i * 12, zz + 0.05]; o.caja(8.4, 0.3, 0.8, { en: [en[0], en[1] - 3.6, zz + 0.3], color: NEON.violeta, emite: 0.25 }); if (q > 0.3) o.caja(7, 6, 0.3, { en, color: q > 0.65 ? 0xffa040 : q > 0.5 ? 0xff4a8c : 0x3a6aff, emite: 0.2 }).caja(0.25, 6, 0.5, { en, color: 0x1c0e34 }); }
      for (const l of [-1, 1]) o.bola(1.5, { en: [p.x + l * 5.0, y - 2.4, zz - 5], color: 0x180a24 }, 14).blanda(3.4, 3, 1.5, 0.7, { en: [p.x + l * 5.0, y - 5.0, zz - 5], color: 0x180a24 }, 2); this.casa.add(malla(o.geometria(), solido({}), 'fachada', 4)); }
    this.#espacio();
  }
  #espacio() {
    this.arriba = new THREE.Group(); const S2 = SATELITES[0]; this.S2 = S2; const o = new Obra();
    SATELITES.forEach((s, i) => { const p = eje(s), x = p.x, y = p.y + 1.1, z = S2 - s, N = i ? NEON.rosa : NEON.cian; o.aro(6.4, 0.5, { en: [x, y, z], color: 0xc8c0e0 }, 48, 10).aro(5.8, 0.14, { en: [x, y, z + 0.5], color: N, emite: 1.1 }, 48, 8).aro(6.9, 0.10, { en: [x, y, z + 0.3], color: NEON.ambar, emite: 1 }, 48, 6); for (let k = 0; k < 6; k++) { const a = k / 6 * 6.2832 + 0.5; o.blanda(2.4, 1.6, 4, 0.3, { en: [x + Math.cos(a) * 7.4, y + Math.sin(a) * 7.4, z - 1.4], giro: [0, 0, a], color: k % 2 ? 0xe8c060 : 0x8a80a8 }, 2); }
      for (const l of [-1, 1]) { o.barra([x + l * 8, y, z], [x + l * 13, y, z], 0.4, { color: 0xc8c0e0 }); for (let k = 0; k < 3; k++) { const cx = x + l * (17 + k * 9.4); o.caja(8.6, 13, 0.25, { en: [cx, y, z], color: 0x1a2a8a, emite: 0.25 }); for (let q = -2; q <= 2; q++) o.caja(8.6, 0.12, 0.34, { en: [cx, y + q * 2.6, z], color: N, emite: 0.4 }); for (const q of [-4.3, 0, 4.3]) o.caja(0.12, 13, 0.34, { en: [cx + q, y, z], color: N, emite: 0.4 }); } } });
    this.arriba.add(malla(o.geometria(), solido({ sinBruma: true }), 'satélites', 4));
    { const g = new Obra(); g.aro(1, 0.034, { color: 0xffffff, emite: 1.1 }, 64, 6); this.arriba.add(serie(g.geometria(), solido({ tinte: true, borde: 0, sinBruma: true }), SUBIDA.map((s, i) => { const p = eje(s), r = 8.5 + i * 0.8; return { m: pose([p.x, p.y + 1.1, S2 - s], [0, 0, 0], [r, r, r]), tinte: PALETA[(i * 3 + 1) % 8] }; }), 'subida')); } // aros que te llevan hacia arriba
    // los enlaces de láser, de satélite en satélite, y la subida desde el centro de datos
    const h = new Obra(), A = eje(SATELITES[0]), B = eje(SATELITES[1]); for (const [q, c] of [[-2.6, NEON.lima], [2.6, NEON.rosa]]) h.barra([A.x + q, A.y + 5.2, 0], [B.x + q, B.y + 5.2, S2 - SATELITES[1]], 0.09, { color: c, emite: 1.2 }, 6); h.barra([B.x, B.y + 6, S2 - SATELITES[1]], [B.x - 300, B.y + 260, S2 - SATELITES[1] - 1500], 0.5, { color: NEON.cian, emite: 1 }, 6); h.barra([A.x, A.y + 6, 0], [A.x + 420, A.y + 160, -1700], 0.5, { color: NEON.violeta, emite: 1 }, 6); this.arriba.add(malla(h.geometria(), solido({ sinBruma: true, borde: 0 }), 'láser', 4));
    // la Tierra de noche: un casquete enorme que casi no se mueve
    this.tierra = malla(new THREE.SphereGeometry(4000, 64, 24, 0, 6.2832, 0, 0.8), material({ transparent: true, propios: { uSale: this.sale = { value: 0 }, uPasa: this.pasa = { value: 0 } }, vert: 'varying vec3 vP, vW; void main(){ vP = position; vec4 q = modelMatrix * vec4(position, 1.0); vW = q.xyz; gl_Position = projectionMatrix * viewMatrix * q; }',
      frag: /* glsl */`varying vec3 vP, vW; uniform float uSale, uPasa; void main(){ vec3 n = normalize(vP), v = normalize(cameraPosition - vW); vec2 p = vP.xz * 0.00022 + vec2(0.31, 0.12 - uPasa); float t = texture2D(tRuido, p).r, tierra = smoothstep(0.47, 0.53, t), ciu = smoothstep(0.52, 0.80, texture2D(tRuido, p * 5.0 + 0.3).g), pun = smoothstep(0.50, 0.78, texture2D(tRuido, p * 31.0).b);
        vec3 c = mix(vec3(0.002, 0.010, 0.040), vec3(0.008, 0.008, 0.022), tierra); c += tierra * (ciu * (0.25 + 2.4 * pun)) * mix(vec3(1.0, 0.42, 0.08), vec3(1.0, 0.1, 0.5), smoothstep(0.4, 0.7, texture2D(tRuido, p * 2.0).a)); c += (vec3(0.25, 0.5, 0.9) * 0.05) * smoothstep(0.5, 0.75, texture2D(tRuido, p * 3.0 + vec2(uPasa * 0.3, 0.6)).a);
        float f = 1.0 - max(dot(n, v), 0.0); c += vec3(0.05, 0.42, 1.0) * pow(f, 5.0) * 1.5 + vec3(0.3, 0.9, 1.0) * pow(f, 22.0) * 1.6; gl_FragColor = vec4(revela(c), uSale); }` }), 'Tierra', 95, false); this.arriba.add(this.tierra);
  }
  actualiza(v, t) {
    const T = v.tau, on = v.fase === 'anda', a = on && T > 13.4 && v.s < Z.fibra + 1; this.grupo.visible = a; if (a) this.grupo.position.set(-v.x, -v.y, v.s - this.S0);
    const c = on && T > 71.2 && v.s < MUROS[3] + 1; this.casa.visible = c; if (c) this.casa.position.set(-v.x, -v.y, v.s - this.S1);
    const e = on && T > 63.6 && T < 73.4; this.arriba.visible = e; if (e) { this.arriba.position.set(-v.x, -v.y, v.s - this.S2); this.sale.value = suave(64.3, 66.2, T) * (1 - suave(71.5, 73.0, T)); this.tierra.visible = this.sale.value > 0.003; this.tierra.position.set(v.x, -4170 + v.y * 0.9, -(v.s - this.S2) - 500); this.pasa.value = acota((T - 64) / 9) * 0.10; }
  }
}
