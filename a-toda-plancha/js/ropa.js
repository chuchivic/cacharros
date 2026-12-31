// El final: un montón de ropa recién planchada. Tiene forma de herradura abierta hacia quien llega, para no atravesar a nadie,
// y al frenar dentro salen calcetines por los aires, que caen despacio.
import * as THREE from 'three';
import { CURVA, NIVEL } from './mundo.js';
import { Obra, solido, serie } from './obra.js';

const COL = [0xe8452c, 0xfff3dc, 0x2f5fb3, 0xf0b23a, 0x4a9a8c, 0xf4c9c0, 0x24346e, 0xffffff], N = 34;
let r = 7; const az = (a = 0, b = 1) => { r = (Math.imul(r, 1664525) + 1013904223) | 0; return a + (b - a) * ((r >>> 0) / 4294967296); };
function gurruño(q) { const g = new THREE.SphereGeometry(0.34, 22, 14), p = g.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = 1 + 0.16 * Math.sin(v.x * 9 + q) * Math.sin(v.z * 8 + q * 2) + 0.06 * Math.sin(v.y * 14 + v.x * 10 + q); v.multiplyScalar(k); p.setXYZ(i, v.x, v.y * 0.62, v.z); } g.computeVertexNormals(); return g; }
function camiseta() { const s = new THREE.Shape(); for (const [i, [x, y]] of [[-0.24, -0.34], [0.24, -0.34], [0.23, 0.12], [0.36, 0.02], [0.44, 0.15], [0.25, 0.33], [0.09, 0.35], [0, 0.28], [-0.09, 0.35], [-0.25, 0.33], [-0.44, 0.15], [-0.36, 0.02], [-0.23, 0.12]].entries()) s[i ? 'lineTo' : 'moveTo'](x, y); const g = new THREE.ExtrudeGeometry(s, { depth: 0.015, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 2 }); return g; }
function calcetin() { const s = new THREE.Shape(); s.moveTo(-0.04, 0.16); s.lineTo(0.04, 0.16); s.lineTo(0.042, -0.02); s.bezierCurveTo(0.05, -0.06, 0.13, -0.06, 0.13, -0.11); s.bezierCurveTo(0.13, -0.15, 0, -0.15, -0.03, -0.12); s.bezierCurveTo(-0.055, -0.09, -0.04, -0.04, -0.04, 0.16); return new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2, curveSegments: 6 }).translate(0, 0, -0.006); }

export class Ropa {
  constructor() {
    const o = new Obra(), G = [0, 1.7, 3.1].map(gurruño), T = camiseta(); let ult = -1; const color = () => { let i; do i = Math.floor(az(0, COL.length)); while (i === ult); ult = i; return COL[i]; };
    // de lado a lado por delante; más alto cuanto más lejos, y nada a menos de 70 cm de los hombros
    for (let i = 0; i < 150; i++) { const a = az(-1.75, 1.75), f = az() ** 0.7, d = 0.95 + 0.85 * Math.cos(a / 1.4) + f * 2.4, alto = 0.12 + f * (1.25 + 0.4 * Math.cos(a)) * az(0.55, 1), e = az(0.85, 1.45); o.pon(G[i % 3], { en: [Math.sin(a) * d, alto, -Math.cos(a) * d], giro: [az(-0.5, 0.5), az(0, 6.3), az(-0.5, 0.5)], escala: [e, az(0.7, 1.1), e], color: color() }); }
    for (const [x, y, z, g, k] of [[-0.95, 0.95, -2.05, 0.5, 0], [0.75, 1.02, -2.25, -0.35, 3], [0.0, 1.28, -2.75, 0.1, 2], [1.55, 0.7, -1.25, -0.9, 4], [-1.6, 0.72, -1.1, 0.95, 5]]) o.pon(T, { en: [x, y, z], giro: [-0.75, g, g * 0.4], escala: [1.25, 1.25, 1], color: COL[k] });
    const des = { cabeza: CURVA, despues: 'q.xy += centro(q.z);' }; this.monton = new THREE.Mesh(o.geometria(), solido(des)); this.monton.name = 'ropa'; this.monton.frustumCulled = false; this.monton.visible = false;
    const c = new Obra().pon(calcetin(), { color: 0xffffff }).geometria(); this.p = Array.from({ length: N }, (_, i) => ({ i })); this.vuelan = serie(c, solido({ tinte: true }), this.p.map((_, i) => ({ m: new THREE.Matrix4(), tinte: COL[i % COL.length] }))); this.vuelan.frustumCulled = false; this.vuelan.visible = false; this.vuelan.name = 'calcetines'; this.t = -1; this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.e = new THREE.Euler(); this.v = new THREE.Vector3(); this.u = new THREE.Vector3(1, 1, 1);
  }
  reinicia() { this.t = -1; this.monton.visible = this.vuelan.visible = false; }
  puf() { this.t = 0; for (const p of this.p) { const a = az(-1.5, 1.5), d = az(1.1, 2.6); Object.assign(p, { x: Math.sin(a) * d, z: -Math.cos(a) * d, y: 0.7, vx: Math.sin(a) * az(0, 0.5), vz: az(-0.3, 0.1), vy: az(1.6, 3.4), g: [az(0, 6), az(0, 6), az(0, 6)], w: [az(-3, 3), az(-2, 2), az(-3, 3)], suelo: 0.45 + 0.42 * (d - 0.9) }); } this.p[0].x = 0.13; this.p[0].z = -0.955; this.p[0].vx = this.p[0].vz = 0; this.p[0].vy = 3.6; this.p[0].suelo = 0.80; this.p[0].cuelga = true; } // uno se queda colgado del cuadro
  actualiza(dt, V) {
    const ve = V.fase === 'fin'; this.monton.visible = ve; if (!ve) { this.t = -1; this.vuelan.visible = false; return; } this.monton.position.set(0, NIVEL - 0.1, V.s - V.sRopa); this.vuelan.visible = this.t >= 0; if (this.t < 0) return; this.t += dt;
    this.p.forEach((p, i) => { if (p.y > p.suelo || p.vy > 0) { p.vy -= 2.3 * dt; p.vy = Math.max(p.vy, -0.75); p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; for (let k = 0; k < 3; k++) p.g[k] += p.w[k] * dt; if (p.y <= p.suelo && p.vy <= 0) { p.y = p.suelo; if (p.cuelga) p.g = [-0.42, 0, 0.12]; else p.g[0] = -1.45; } } this.vuelan.setMatrixAt(i, this.m.compose(this.v.set(p.x, p.y, p.z), this.q.setFromEuler(this.e.set(...p.g)), this.u)); }); this.vuelan.instanceMatrix.needsUpdate = true;
  }
}
