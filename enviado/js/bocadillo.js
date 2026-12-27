// Tu bocadillo: un marco de tubo de neón con su pico, un sillón y, delante, lo que dices. No se mueve nunca de tu alrededor.
import * as THREE from 'three';
import { material, malla } from './mundo.js';
import { Obra, solido } from './obra.js';
import { lienzo, LETRA } from './pintura.js';

/** Puntos de un rectángulo redondeado en el plano XY. */
export function marco(w, h, r, n = 8) { const P = []; for (const [sx, sy, a0] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let i = 0; i <= n; i++) { const a = (a0 + i / n) * Math.PI / 2; P.push([sx * (w / 2 - r) + Math.cos(a) * r, sy * (h / 2 - r) + Math.sin(a) * r]); } return P; }
function lazo(o, P, r, op, lados = 8) { P.forEach((p, i) => { const q = P[(i + 1) % P.length]; if (Math.hypot(...p.map((x, k) => x - q[k])) > 1e-4) o.barra(p, q, r, op, lados).bola(r, { ...op, en: p }, lados); }); }

export class Bocadillo {
  constructor() {
    this.grupo = new THREE.Group(); const o = new Obra(), M = { color: 0xffffff, emite: 1 }, OSC = 0x1c1236, CUERO = 0x5a2a9a;
    const W = 2.5, H = 2.36, R = 0.5, cy = 1.09, zf = -1.32, zt = 0.75, P = marco(W, H, R);
    // marco de delante, con el pico abajo a la derecha
    const F = []; for (const [x, y] of P) F.push([x, y + cy, zf]); const i0 = F.length - 9; F.splice(i0, 9, [W / 2 - 1.05, cy - H / 2, zf], [W / 2 + 0.12, cy - H / 2 - 0.42, zf + 0.04], [W / 2, cy - H / 2 + 0.62, zf]); lazo(o, F, 0.024, M);
    lazo(o, P.map(([x, y]) => [x * 0.96, y * 0.96 + cy, zt]), 0.018, M, 6);
    for (const [sx, sy] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) o.barra([sx * (W / 2 - 0.15), cy + sy * (H / 2 - 0.15), zf], [sx * (W / 2 - 0.15) * 0.96, cy + sy * (H / 2 - 0.15) * 0.96, zt], 0.012, { color: 0xffffff, emite: 0.6 }, 6);
    // suelo
    o.blanda(1.9, 0.07, 2.0, 0.03, { en: [0, -0.045, -0.28], color: OSC }, 2); for (const x of [-0.93, 0.93]) o.caja(0.012, 0.012, 1.86, { en: [x, -0.005, -0.28], color: 0xffffff, emite: 0.8 });
    // sillón
    o.blanda(0.72, 0.2, 0.68, 0.08, { en: [0, 0.36, 0.05], color: CUERO }).blanda(0.78, 0.26, 0.7, 0.05, { en: [0, 0.15, 0.06], color: OSC }).blanda(0.74, 0.8, 0.2, 0.09, { en: [0, 0.8, 0.44], giro: [-0.12, 0, 0], color: CUERO });
    for (const l of [-1, 1]) { o.blanda(0.15, 0.46, 0.66, 0.07, { en: [l * 0.45, 0.35, 0.06], color: CUERO }); o.hilo([[l * 0.45, 0.10, -0.285], [l * 0.45, 0.50, -0.285], [l * 0.45, 0.592, -0.18], [l * 0.45, 0.592, 0.3]], 0.008, { color: 0xffffff, emite: 0.9 }, { seg: 20, lados: 6 }); }
    // peana del mensaje
    o.blanda(1.0, 0.1, 0.26, 0.04, { en: [0, 0.05, -1.14], color: OSC }, 2); this.fijo = malla(o.geometria(), solido({ mio: true, borde: 0.35, sinBruma: true }), 'bocadillo', 1, false);
    // «ok», en tubo de neón; la respuesta de vuelta va pintada en un cartel
    const k = new Obra(), y = 0.36, z = -1.14; k.aro(0.17, 0.034, { en: [-0.22, y, z], color: 0xffffff, emite: 1.3 }, 40, 12); const b = (p, q) => k.barra(p, q, 0.034, { color: 0xffffff, emite: 1.3 }, 12).bola(0.034, { en: p, color: 0xffffff, emite: 1.3 }).bola(0.034, { en: q, color: 0xffffff, emite: 1.3 }); b([0.09, y - 0.17, z], [0.09, y + 0.33, z]); b([0.09, y - 0.03, z], [0.31, y + 0.17, z]); b([0.17, y + 0.04, z], [0.33, y - 0.17, z]); for (const x of [-0.22, 0.09, 0.33]) k.barra([x, 0.1, z], [x, y - 0.2, z], 0.008, { color: 0x222222 }, 6);
    this.ok = malla(k.geometria(), solido({ mio: true, borde: 0, sinBruma: true }), 'ok', 1, false);
    const L = lienzo(768, 176); this.L = L; this.cartel = malla(new THREE.PlaneGeometry(1.16, 0.266), material({ transparent: true, depthWrite: false, propios: { tImg: { value: L.t } }, vert: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', frag: 'uniform sampler2D tImg; varying vec2 vU; void main(){ vec4 t = texture2D(tImg, vU); gl_FragColor = vec4(revela(mix(uMio * 1.5, vec3(2.0), t.g)), t.a); }' }), 'cartel', 125, false); this.cartel.position.set(0, 0.32, -1.14);
    this.grupo.add(this.fijo, this.ok, this.cartel); this.di('ok');
  }
  di(t) {
    this.ok.visible = t === 'ok'; this.cartel.visible = !this.ok.visible; if (this.ok.visible) return; const { x, t: tex } = this.L; x.clearRect(0, 0, 768, 176); x.font = `118px ${LETRA}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#f00'; x.shadowColor = '#f00'; x.shadowBlur = 26; x.fillText(t, 384, 92, 720); x.shadowBlur = 0; x.fillStyle = '#ff0'; x.fillText(t, 384, 92, 720); tex.needsUpdate = true;
  }
}
