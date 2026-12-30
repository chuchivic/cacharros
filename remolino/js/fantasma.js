// Cómo se usa, sin leer: una espátula de luz (o un dedo) da la primera pasada y, cuando ya se ha pintado un rato, una losa de luz sube y se cuelga.
// No tocan la pintura. Se van en cuanto se hace lo que enseñan, y no vuelven: queda apuntado en el navegador.
import * as THREE from 'three';
import { ANCHO, FONDO } from './losa.js';
const CLAVE = 'remolino.sabe', suave = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, luz = () => new THREE.MeshBasicMaterial({ color: 0xffd48a, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
const lee = () => { try { return JSON.parse(localStorage.getItem(CLAVE)) ?? {}; } catch { return {}; } };
export class Fantasma {
  constructor(espatula) {
    this.grupo = new THREE.Group(); this.sabe = lee(); this.mat = luz(); this.matLosa = luz(); this.t = 0; this.pintado = 0; this.quieto = 0; this.veces = 0; this.que = null;
    this.hoja = espatula; espatula.pasta.malla.removeFromParent(); espatula.traverse((o) => { if (o.isMesh) o.material = this.mat; });
    this.dedo = new THREE.Group(); // índice estirado, los otros tres recogidos y la palma
    for (const [x, y, z, r, l, g] of [[0, 0.045, 0, 0.0085, 0.072, 0], [0.019, 0.083, 0.012, 0.0088, 0.022, 0.5], [0.037, 0.086, 0.012, 0.0085, 0.02, 0.5], [0.053, 0.091, 0.01, 0.0075, 0.016, 0.5], [0.028, 0.125, 0, 0.03, 0.03, 0], [-0.012, 0.105, 0.014, 0.0092, 0.035, -0.5]]) { const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, l, 8, 16).scale(1, 1, r > 0.02 ? 0.45 : 1).rotateZ(g < 0 ? g : 0).translate(x, y, z), this.mat); this.dedo.add(m); }
    this.losa = new THREE.Group(); const g = new THREE.BoxGeometry(ANCHO, 0.02, FONDO).translate(0, 0.004, 0); this.canto = new THREE.LineBasicMaterial({ color: 0xffd48a, transparent: true, opacity: 0, depthWrite: false }); this.losa.add(new THREE.Mesh(g, this.matLosa), new THREE.LineSegments(new THREE.EdgesGeometry(g), this.canto));
    this.grupo.add(this.hoja, this.dedo, this.losa); for (const o of this.grupo.children) o.visible = false;
  }
  aprende(k) { if (this.sabe[k]) return; this.sabe[k] = 1; try { localStorage.setItem(CLAVE, JSON.stringify(this.sabe)); } catch { /* sin memoria, lo enseña otra vez */ } }
  /** libre: nadie tiene nada entre manos · avance: metros pintados en este fotograma · conDedo, vr · altura(x, z): mm de pintura. Devuelve si la losa de luz va hacia la pared. */
  actualiza(dt, { libre, avance, conDedo, vr, altura }) {
    this.pintado += avance; this.quieto = avance > 0 || !libre ? 0 : this.quieto + dt; if (this.pintado > 0.15) this.aprende('pinta');
    const que = !libre ? null : !this.sabe.pinta ? 'pinta' : vr && !this.sabe.cuelga && this.pintado > 2.5 && this.veces < 2 && (this.que === 'cuelga' || this.quieto > 3) ? 'cuelga' : null;
    if (que !== this.que) { this.que = que; this.t = que === 'pinta' ? -1 : 0; } this.t += dt; const { t } = this; let sube = false;
    this.hoja.visible = this.dedo.visible = this.losa.visible = false; if (!que || t < 0) return false;
    if (que === 'pinta') { // del amarillo al azul y al blanco, y se levanta
      const c = t % 4.4, s = suave(0.7, 2.9, c), a = 1.35 + s * 3.9, x = 0.012 + Math.cos(a) * 0.105, z = Math.sin(a) * 0.062 - 0.012, alza = 0.07 * (1 - suave(0, 0.7, c)) + 0.09 * suave(2.9, 3.5, c); this.mat.opacity = 0.5 * suave(0, 0.5, c) * (1 - suave(3, 3.6, c)); const m = conDedo ? this.dedo : this.hoja; m.visible = this.mat.opacity > 0.01;
      m.position.set(x, 0.0015 + alza + altura(x, z) * 0.0004, z); const d = a + Math.PI; if (conDedo) m.rotation.set(0.95, 0, -0.25); else m.rotation.set(0.12, -Math.atan2(Math.sin(d), Math.abs(Math.cos(d)) + 0.25) * 0.6 + 0.35, 0, 'YXZ');
    } else { // sube, se pone de cara y se va hacia el marco
      const s = suave(0.3, 1.9, t), v = suave(2, 3, t), o = suave(0, 0.4, t) * (1 - suave(2.5, 3, t)); this.losa.visible = true; this.matLosa.opacity = 0.2 * o; this.canto.opacity = 0.9 * o; this.losa.position.set(0, 0.3 * s + 0.06 * v, -0.45 * v); this.losa.rotation.x = 1.05 * s + 0.4 * v; sube = t > 1.2; if (t > 4) { this.veces++; this.quieto = -12; this.que = null; }
    }
    return sube;
  }
}
