// El plano del barrio: en la mano izquierda con gafas, a pantalla completa sin ellas. Señalar un sitio lleva allí.
import * as THREE from 'three';

const W = 1200, H = 2000, ANCHO = 0.36;
export function dibuja(B) {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), [x0, z0] = B.marco, camino = (a, n = a.length, k = 10) => { g.beginPath(); for (let i = 0; i + 1 < n; i += 2) g.lineTo(a[i] / k - x0, a[i + 1] / k - z0); };
  g.fillStyle = '#efe9da'; g.fillRect(0, 0, W, H); g.fillStyle = '#c3d6a4'; for (const v of B.plano.verde) { camino(v); g.fill(); } g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#d6c7a6'; g.lineWidth = 2.4; for (const s of B.plano.sendas) { camino(s); g.stroke(); }
  for (const [k, e] of [['#c9bda5', 3], ['#ffffff', 0]]) { g.strokeStyle = k; for (const s of B.plano.calles) { g.lineWidth = s.at(-1) / 10 + e; camino(s, s.length - 1); g.stroke(); } }
  g.fillStyle = '#d9a28a'; g.strokeStyle = '#a86f58'; g.lineWidth = 1; for (const e of B.edificios) { camino(e.p, e.p.length, 100); g.closePath(); for (const h of e.i ?? []) { for (let i = 0; i < h.length; i += 2) g[i ? 'lineTo' : 'moveTo'](h[i] / 100 - x0, h[i + 1] / 100 - z0); g.closePath(); } g.fill('evenodd'); g.stroke(); }
  const E = B.estadio; g.fillStyle = '#8f7cab'; g.beginPath(); E.r.forEach((r, i) => { const a = i / E.r.length * 2 * Math.PI; g.lineTo(E.x + Math.cos(a) * r - x0, E.z + Math.sin(a) * r - z0); }); g.fill(); g.fillStyle = '#7fb069'; g.fillRect(E.x - 34 - x0, E.z - 52 - z0, 68, 104); g.fillStyle = '#6db3cf'; for (const p of B.piscinas) { camino(p, p.length, 100); g.fill(); }
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '600 15px "Segoe UI", Roboto, Arial, sans-serif'; g.lineWidth = 4; g.strokeStyle = 'rgba(255,255,255,.92)'; g.fillStyle = '#4a4238'; for (const [n, x, z, a] of B.plano.rotulos) { g.save(); g.translate(x - x0, z - z0); g.rotate(Math.cos(a) < 0 ? a + Math.PI : a); const t = n.replace(/^Calle (de la |del |de )?/, ''); g.strokeText(t, 0, 0); g.fillText(t, 0, 0); g.restore(); }
  B.lugares.forEach((l) => { const x = l.x - x0, z = l.z - z0; g.fillStyle = '#17386e'; g.beginPath(); g.arc(x, z, 13, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 4; g.stroke(); g.font = '700 33px "Segoe UI", Roboto, Arial, sans-serif'; const w = g.measureText(l.n).width / 2 + 6, X = Math.min(W - w, Math.max(w, x)); g.lineWidth = 7; g.strokeStyle = 'rgba(255,255,255,.95)'; g.strokeText(l.n, X, z - 35); g.fillStyle = '#17386e'; g.fillText(l.n, X, z - 35); });
  g.strokeStyle = '#17386e'; g.lineWidth = 14; g.strokeRect(7, 7, W - 14, H - 14); return c;
}

export class Plano {
  constructor(B, lienzo) {
    this.B = B; const t = new THREE.CanvasTexture(lienzo); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; this.alto = ANCHO * H / W; this.g = new THREE.Group(); this.g.name = 'plano'; this.g.visible = false;
    this.hoja = new THREE.Mesh(new THREE.PlaneGeometry(ANCHO, this.alto), new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide, toneMapped: false })); const f = new THREE.Shape(); f.moveTo(0, 0.013); f.lineTo(0.008, -0.009); f.lineTo(0, -0.004); f.lineTo(-0.008, -0.009);
    this.yo = new THREE.Mesh(new THREE.ShapeGeometry(f), new THREE.MeshBasicMaterial({ color: 0xd2362a, toneMapped: false, side: THREE.DoubleSide })); this.yo.position.z = 0.002; this.punta = new THREE.Mesh(new THREE.RingGeometry(0.0045, 0.0075, 24), new THREE.MeshBasicMaterial({ color: 0xd2362a, toneMapped: false, side: THREE.DoubleSide })); this.punta.position.z = 0.003; this.punta.visible = false; this.g.add(this.hoja, this.yo, this.punta);
    this.g.position.set(0.06, 0.12, -0.2); this.g.rotation.set(-0.75, 0, 0); this.rayo = new THREE.Mesh(new THREE.CylinderGeometry(0.0012, 0.0012, 1, 6).rotateX(Math.PI / 2).translate(0, 0, -0.5), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7, toneMapped: false })); this.rayo.visible = false; this.rayo.renderOrder = 46;
  }
  aHoja(x, z) { const [x0, z0] = this.B.marco; return [((x - x0) / W - 0.5) * ANCHO, (0.5 - (z - z0) / H) * this.alto]; }
  /** Lugar marcado a menos de d metros, o el punto suelto. */
  sitio(x, z, d = 45) { let m = null, q = d; for (const l of this.B.lugares) { const r = Math.hypot(l.x - x, l.z - z); if (r < q) { q = r; m = l; } } return m ?? { x, z, g: null }; }
  actualiza(j, brillo) {
    this.punta.visible = this.rayo.visible = false; this.elegido = null; if (!this.g.visible) return; this.hoja.material.color.setScalar(brillo); const [x, y] = this.aHoja(j.cabeza.x, j.cabeza.z); this.yo.position.x = x; this.yo.position.y = y; this.yo.rotation.z = j.giro;
    const L = j.lados.find((l) => l.fuente && l.lado === 'right'); if (!L) return; if (this.rayo.parent !== L.rayo) L.rayo.add(this.rayo); this.g.updateWorldMatrix(true, false); const inv = new THREE.Matrix4().copy(this.g.matrixWorld).invert(), o = new THREE.Vector3().setFromMatrixPosition(L.rayo.matrixWorld).applyMatrix4(inv), d = new THREE.Vector3(0, 0, -1).applyMatrix4(L.rayo.matrixWorld).applyMatrix4(inv).sub(o); if (o.z * d.z >= 0) return; const t = -o.z / d.z, a = o.x + d.x * t, b = o.y + d.y * t; if (Math.abs(a) > ANCHO / 2 || Math.abs(b) > this.alto / 2 || t > 2) return;
    const [x0, z0] = this.B.marco, s = this.elegido = this.sitio(x0 + (a / ANCHO + 0.5) * W, z0 + (0.5 - b / this.alto) * H), [u, v] = this.aHoja(s.x, s.z); this.punta.position.set(u, v, 0.003); this.punta.scale.setScalar(s.n ? 1.5 : 1); this.punta.visible = this.rayo.visible = true; this.rayo.scale.z = t;
  }
}
