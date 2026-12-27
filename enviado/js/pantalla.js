// El principio: estás sentado en la pantalla de un móvil gigante, en la casilla de escribir. Un pulgar baja y pulsa enviar.
import * as THREE from 'three';
import { material, malla, NEON } from './mundo.js';
import { Obra, solido } from './obra.js';
import { lienzo, LETRA, Rotulos } from './pintura.js';
import { acota, suave } from './ruta.js';
import { ESPERA } from './viaje.js';

const AN = 26, LA = 58, ZC = -20, BOTON = [4.6, -7.2, 2.3]; // la pantalla, y el botón: x, z y radio
export class Pantalla {
  constructor(lamina) {
    this.grupo = new THREE.Group(); this.L = lienzo(1024, 2284); this.pulsa = { value: -9 }; this.cerca = { value: 0 };
    const g = new THREE.PlaneGeometry(AN, LA).rotateX(-Math.PI / 2); this.suelo = malla(g, material({ propios: { tImg: { value: this.L.t }, uPulsa: this.pulsa, uCerca: this.cerca }, vert: 'varying vec2 vU; varying vec3 vP, vW; void main(){ vU = uv; vP = position; vec4 q = modelMatrix * vec4(position, 1.0); vW = q.xyz; gl_Position = projectionMatrix * viewMatrix * q; }',
      frag: /* glsl */`uniform sampler2D tImg; uniform float uPulsa, uCerca; varying vec2 vU; varying vec3 vP, vW; void main(){ vec3 c = pow(texture2D(tImg, vU).rgb, vec3(2.2)); vec2 b = vP.xz - vec2(${BOTON[0].toFixed(1)}, ${(BOTON[1] - ZC).toFixed(1)}); float r = length(b), t = uT - uPulsa;
        c *= 1.0 - 0.75 * uCerca * smoothstep(7.5, 1.0, length((b - vec2(1.0, 0.6)) * vec2(0.8, 1.0))); // la sombra del pulgar
        if (t > 0.0) { float R = t * 26.0; c += (uMio + 0.2) * exp(-pow((r - R) * 0.45, 2.0)) * 1.6 * exp(-t * 1.3); }
        vec3 v = normalize(cameraPosition - vW); c += (uLA + uLB) * 0.10 * pow(1.0 - max(v.y, 0.0), 6.0); gl_FragColor = vec4(revela(bruma(c, vW)), 1.0); }` }), 'pantalla', 5); this.suelo.position.set(0, -0.09, ZC); this.grupo.add(this.suelo);
    const o = new Obra(); { // el canto del móvil y el botón
      for (const l of [-1, 1]) o.caja(0.5, 0.9, LA + 1, { en: [l * (AN / 2 + 0.25), 0.1, ZC], color: 0x2a2040 }).caja(0.08, 0.08, LA, { en: [l * (AN / 2 + 0.02), 0.58, ZC], color: NEON.violeta, emite: 0.9 }); o.caja(AN + 1, 0.9, 0.5, { en: [0, 0.1, ZC - LA / 2 - 0.2], color: 0x2a2040 }); }
    [1, 2, 3, 4, 5].forEach((k) => o.blanda(1.1, k * 1.5, 0.5, 0.2, { en: [6.2 + k * 1.5, k * 0.75, ZC - LA / 2 + 5], color: k < 5 ? NEON.menta : 0x3a2a6a, emite: k < 5 ? 0.85 : 0.1 }, 2)); this.titulo = [['Mamá', NEON.rosa], ['Mi niño', NEON.cian]].map(([n, c]) => { const M = new Rotulos(lamina).pon(lamina.rotulo(n, c, { px: 90 }), [0, 12.5, ZC - LA / 2 + 5], 7.5).malla('con quién hablas', 1.6); M.renderOrder = 4; this.grupo.add(M); return M; }); this.canto = malla(o.geometria(), solido({}), 'canto', 4); const b = new Obra(), [x, z, r] = BOTON; b.tubo(r, r * 1.04, 0.5, { en: [0, 0.1, 0], color: 0xffffff, emite: 0.32 }, 40).aro(r, 0.07, { en: [0, 0.35, 0], giro: [Math.PI / 2, 0, 0], color: 0xffffff, emite: 1 }, 48, 8);
    { const f = new THREE.Shape([[-1.0, 0.95], [1.35, 0], [-1.0, -0.95], [-0.62, 0]].map((p) => new THREE.Vector2(...p))), e = new THREE.ExtrudeGeometry(f, { depth: 0.12, bevelEnabled: false }); b.pon(e, { en: [0.0, 0.34, 0], giro: [-Math.PI / 2, 0, Math.PI / 2], color: 0xfffafa, emite: 0.9 }); } // un avión de papel, apuntando hacia donde vas a salir
    this.boton = malla(b.geometria(), solido({ mio: true }), 'botón', 4); this.boton.position.set(x, 0, z); this.grupo.add(this.canto, this.boton);
    // el pulgar: baja de canto, con la huella encendida
    const d = new Obra(), P = 0xc98a78; { const L = [[-3.0, 0], [-2.85, 0.9], [-2.4, 1.6], [-1.5, 2.2], [0, 2.52], [2, 2.5], [4.2, 2.25], [6.4, 2.35], [8.2, 2.62], [10, 2.5], [13, 2.45], [17, 2.9], [21, 3.9], [26, 5.6]], g = new THREE.LatheGeometry(new THREE.SplineCurve(L.map(([z, r]) => new THREE.Vector2(r, z))).getPoints(52), 40).rotateX(Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), z = p.getZ(i), pu = Math.exp(-(((z - 0.6) / 3.2) ** 2)); p.setY(i, y < 0 ? y * (0.86 + 0.16 * pu) : y * (0.80 + 0.14 * Math.min(1, Math.max(0, z / 8)))); } g.computeVertexNormals(); d.pon(g, { color: P }); }
    this.dedo = new THREE.Group(); this.dedo.add(malla(d.geometria(), solido({ borde: 1.1, cabezaF: 'uniform float uCerca;', propios: { uCerca: this.cerca }, luzDe: 'vec2 h = vec2(vL.x, vL.z * 0.8 + 0.3); float hr = length(h * vec2(1.0, 0.8 + 0.25 * h.y)) + 0.25 * texture2D(tRuido, h * 0.06).r; float hu = raya(hr * 3.2 + 0.1 * h.x, 0.13) * smoothstep(2.3, 1.2, hr) * smoothstep(-0.2, -1.2, vL.y) * step(vL.z, 3.0); suma = uMio * hu * (0.7 + 1.6 * uCerca) + uMio * 0.5 * uCerca * smoothstep(0.5, -2.2, vL.y) * smoothstep(5.0, 0.0, length(vL.xz)); emite *= 1.0 - hu;' }), 'pulgar', 4));
    const u = new Obra(); u.bola(1.62, { en: [0, 1.18, -0.55], escala: [1, 0.56, 1.32], giro: [-0.2, 0, 0], color: 0xffffff }, 28); this.una = malla(u.geometria(), solido({ mio: true, borde: 0.9 }), 'uña', 4); this.dedo.add(this.una); this.dedo.rotation.set(-0.62, 0.42, 0, 'YXZ'); this.grupo.add(this.dedo); this.escribe(0);
  }
  /** vuelta 0: el móvil de quien dice «ok». 1: el de su madre. */
  escribe(vuelta) {
    this.titulo.forEach((m, i) => { m.visible = i === vuelta; });
    const { x, t } = this.L, E = 1024 / AN, Y = (z) => (z - (ZC - LA / 2)) * E, X = (m) => (m + AN / 2) * E; x.fillStyle = '#0b0620'; x.fillRect(0, 0, 1024, 2284); x.lineCap = 'round';
    x.strokeStyle = '#1d1248'; x.lineWidth = 2; for (let k = 0; k < 1024; k += 64) { x.beginPath(); x.moveTo(k, 0); x.lineTo(k, 2284); x.stroke(); } for (let k = 0; k < 2284; k += 64) { x.beginPath(); x.moveTo(0, k); x.lineTo(1024, k); x.stroke(); }
    x.fillStyle = '#1a0f44'; x.fillRect(0, 0, 1024, Y(-43)); x.fillStyle = '#18d8ff'; x.fillRect(0, Y(-43), 1024, 5); // cabecera
    const caja = (a, b, w, h, r, f, s, g = 6) => { x.beginPath(); x.roundRect(X(a), Y(b), w * E, h * E, r * E); if (f) { x.fillStyle = f; x.fill(); } if (s) { x.strokeStyle = s; x.lineWidth = g; x.stroke(); } }; x.shadowColor = '#ff2a8c'; x.shadowBlur = 24; caja(-12, -10.4, 13.4, 13.6, 2.6, '#140a34', '#ff2a8c'); x.shadowBlur = 0; // la casilla de escribir, contigo dentro
    x.fillStyle = '#ff2a8c'; x.fillRect(X(1.9 - 4.0), Y(-2.2), 5, 3.4 * E); x.fillStyle = '#4a3a8a'; x.font = `44px ${LETRA}`; x.fillText(vuelta ? 'escribe a tu hijo' : 'escribe a mamá', X(-11), Y(-8.4));
    const T = ['qwertyuiop', 'asdfghjklñ', 'zxcvbnm']; T.forEach((f, i) => [...f].forEach((l, j) => { const a = -12.2 + j * 2.45 + (i === 2 ? 3.6 : 0), b = 4.2 + i * 2.0; caja(a, b, 2.15, 1.7, 0.35, '#1a1040', '#3a2490', 3); x.fillStyle = '#b8a8ff'; x.font = `38px ${LETRA}`; x.textAlign = 'center'; x.fillText(l, X(a + 1.07), Y(b + 1.15)); x.textAlign = 'left'; })); t.needsUpdate = true;
  }
  /** Los mensajes de antes, de pie sobre la pantalla, como carteles. */
  charla(M, vuelta) { const L = vuelta ? [['ok', 1, -35], ['seguro', -1, -28], ['ok', 1, -20.5]] : [['bien', -1, -35], ['si', 1, -28], ['seguro', -1, -20.5]]; for (const [k, l, z] of L) M.pon(k, l * 5.2, 1.9 + (-z - 20.5) * 0.24, z - this.s, { alto: 3.1, giro: -l * 0.18, color: l < 0 ? NEON.violeta : vuelta ? NEON.rosa : NEON.cian }); }
  actualiza(v, t, M) {
    const ve = v.fase === 'espera' || v.fase === 'anda' && v.y > -2.2; this.grupo.visible = ve; if (!ve) return; this.s = -v.s; this.grupo.position.set(-v.x, -v.y, v.s); if (v.fase === 'espera' || v.y > -0.9) this.charla(M, v.vuelta);
    const T = v.fase === 'espera' ? v.t : ESPERA.pulsa + v.tau * 2, b = acota((T - ESPERA.baja) / (ESPERA.pulsa - ESPERA.baja)), sube = suave(ESPERA.pulsa + 0.15, ESPERA.pulsa + 2, T), a = (1 - b) ** 1.5 + sube, y = 24 * a, tope = 2.7; this.cerca.value = b * (1 - sube); this.dedo.visible = T > ESPERA.baja - 0.2; this.dedo.position.set(BOTON[0] + 0.32 * y, tope + y, BOTON[1] + 0.1 * y); const aprieta = suave(ESPERA.pulsa - 0.1, ESPERA.pulsa, T) * (1 - sube); this.boton.position.y = -0.22 * aprieta; this.dedo.scale.set(1 + 0.04 * aprieta, 1 - 0.07 * aprieta, 1); this.boton.scale.setScalar(1 + 0.03 * Math.sin(t * 2.4) * (1 - acota(b * 3)));
  }
}
