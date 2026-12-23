// Una mano 3D con huesos para pruebas: se le dan ángulos exactos y devuelve la imagen que vería una cámara, y la verdad de cada punto.
// Malla «generic-hand» de @webxr-input-profiles/assets (MIT, ver LICENSE.md).
import * as T from 'three';
import { GLTFLoader } from './GLTFLoader.js';
const NOM = ['wrist', 'thumb-metacarpal', 'thumb-phalanx-proximal', 'thumb-phalanx-distal', 'thumb-tip', ...['index', 'middle', 'ring', 'pinky'].flatMap(d => ['phalanx-proximal', 'phalanx-intermediate', 'phalanx-distal', 'tip'].map(p => `${d}-finger-${p}`))];
const V = (x, y, z) => new T.Vector3(x, y, z), G = Math.PI / 180;
export const BASE = { flex: [[0, 5, 5], [8, 10, 6], [8, 10, 6], [8, 10, 6], [8, 10, 6]], abre: 1, pos: [0, 4, -50], cab: 0, gui: 0, ali: 0 };      // cabeceo (+ yemas hacia la cámara), guiñada, alabeo; grados y cm
function pielTex() {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 512, 512);
  let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 1400; i++) { const q = 4 + r() * 26; g.fillStyle = `rgba(${r() < .5 ? '190,60,40' : '120,80,50'},${.012 + r() * .03})`; g.beginPath(); g.arc(r() * 512, r() * 512, q, 0, 7); g.fill(); }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
}
export class Mano3D {
  constructor(W = 640, H = 480, fov = 48) {
    this.W = W; this.H = H; this.r = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); this.r.setSize(W, H, false); this.r.shadowMap.enabled = true; this.r.toneMapping = T.ACESFilmicToneMapping; this.r.toneMappingExposure = 1.05;
    this.cam = new T.PerspectiveCamera(fov, W / H, 1, 500); this.sc = new T.Scene(); this.sc.background = new T.Color('#8a8f8e');
    const k = new T.DirectionalLight('#fff1e0', 2.6); k.position.set(-30, 60, 40); k.castShadow = true; k.shadow.mapSize.set(1024, 1024); Object.assign(k.shadow.camera, { left: -25, right: 25, top: 25, bottom: -25, near: 1, far: 260 }); k.shadow.bias = -.002; k.shadow.normalBias = .15; k.target.position.set(0, 0, -50); this.luz = k;
    this.sc.add(k, k.target, new T.HemisphereLight('#dfe8ff', '#8a6a58', 1.5)); const f = new T.DirectionalLight('#cfe0ff', .7); f.position.set(50, 0, 20); this.sc.add(f);
    this.c2 = document.createElement('canvas'); this.c2.width = W; this.c2.height = H; this.g = this.c2.getContext('2d', { willReadFrequently: false });
    this.grano = document.createElement('canvas'); this.grano.width = this.grano.height = 256; const q = this.grano.getContext('2d'), d = q.createImageData(256, 256); for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() * 255; d.data[i] = v; d.data[i + 1] = v * .8 + Math.random() * 50; d.data[i + 2] = Math.random() * 255; d.data[i + 3] = 22; } q.putImageData(d, 0, 0);
  }
  async carga(piel = '#d9a184') {
    const g = await new GLTFLoader().loadAsync(new URL('./right.glb', import.meta.url).href); this.o = g.scene; this.sc.add(this.o); this.o.scale.setScalar(100); this.o.updateMatrixWorld(true);
    this.b = NOM.map(n => this.o.getObjectByName(n)); this.meta = ['index', 'middle', 'ring', 'pinky'].map(d => this.o.getObjectByName(`${d}-finger-metacarpal`));
    for (const m of this.meta) this.b[0].attach(m); for (let f = 0; f < 5; f++) for (let k = 0; k < 4; k++) (k ? this.b[f * 4 + k] : f ? this.meta[f - 1] : this.b[0]).attach(this.b[f * 4 + k + 1]);      // en el original los huesos son hermanos; aquí se encadenan
    this.o.updateMatrixWorld(true); this.o.traverse(m => { if (m.isMesh) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.material = new T.MeshPhysicalMaterial({ color: piel, map: pielTex(), roughness: .62, sheen: .5, sheenColor: new T.Color('#ff8866'), sheenRoughness: .5 }); this.malla = m; } });
    const P = this.b.map(b => b.getWorldPosition(V())); this.rq = this.b.map(b => b.quaternion.clone());
    const y = P[9].clone().sub(P[0]).normalize(), x0 = P[17].clone().sub(P[5]), n = x0.clone().cross(y).normalize(), x = y.clone().cross(n); this.pal = new T.Matrix4().makeBasis(x, y, n); this.P0 = P;
    const ejeL = (i, w) => w.clone().applyQuaternion(this.b[i].getWorldQuaternion(new T.Quaternion()).invert()).normalize();
    // eje de flexión de cada articulación, en su propio sistema: girar en positivo lleva la yema hacia la palma
    this.eje = {}; this.ejeN = {}; for (let f = 1; f < 5; f++) for (let k = 0; k < 3; k++) { const i = 1 + f * 4 + k, d = P[i + 1].clone().sub(P[i]).normalize(); this.eje[i] = ejeL(i, d.clone().cross(n.clone().negate()).normalize()); if (!k) this.ejeN[i] = ejeL(i, n); }
    for (let k = 0; k < 3; k++) { const i = 1 + k, d = P[i + 1].clone().sub(P[i]).normalize(), haciaDentro = P[17].clone().sub(P[i]).normalize().addScaledVector(n, -.55); this.eje[i] = ejeL(i, d.clone().cross(haciaDentro).normalize()); }
    this.raiz = new T.Group(); this.sc.add(this.raiz); this.raiz.add(this.o); this.o.applyMatrix4(new T.Matrix4().copy(this.pal).invert().multiply(new T.Matrix4().makeTranslation(-P[0].x, -P[0].y, -P[0].z)));      // muñeca en el origen, dedos a +y, dorso a +z
    this.brazo = new T.Mesh(new T.CylinderGeometry(2.55, 3.9, 26, 28, 1), this.malla.material); this.brazo.geometry.translate(0, -13, 0); this.brazo.geometry.scale(1, 1, .8); this.brazo.castShadow = true; const pm = new T.Mesh(new T.SphereGeometry(2.6, 24, 16), this.malla.material); pm.scale.set(1, 1, .8); this.brazo.add(pm); this.raiz.add(this.brazo);
    this.tapa = new T.Mesh(new T.BoxGeometry(1, 1, 1), new T.MeshStandardMaterial({ color: '#3d5a80' })); this.tapa.visible = false; this.sc.add(this.tapa); return this;
  }
  // P: {flex:[5][3] grados, abre, pos, cab, gui, ali, tapa: índice de yema tapada, izq}
  pon(P) {
    P = { ...BASE, ...P }; const S = [-7, -1, 6, 13], q = new T.Quaternion();
    for (let f = 0; f < 5; f++) for (let k = 0; k < 3; k++) { const i = (f ? 1 + f * 4 : 1) + k; this.b[i].quaternion.copy(this.rq[i]); if (f && !k) this.b[i].quaternion.multiply(q.setFromAxisAngle(this.ejeN[i], -S[f - 1] * P.abre * G * (1 - Math.min(1, P.flex[f][0] / 90)))); this.b[i].quaternion.multiply(q.setFromAxisAngle(this.eje[i], P.flex[f][k] * G)); }
    // base: dedos hacia abajo (giro de 180° en el plano de la imagen), dorso a la cámara
    const e = new T.Quaternion().setFromEuler(new T.Euler(-P.cab * G, P.gui * G, (180 + P.ali) * G, 'ZYX')); this.raiz.quaternion.copy(e); this.raiz.position.set(...P.pos); this.raiz.scale.set(P.izq ? -1 : 1, 1, 1);
    this.brazo.rotation.set((P.brazo?.[0] ?? -20) * G, 0, (P.brazo?.[1] ?? 12) * G); this.raiz.updateMatrixWorld(true);
    const J = this.b.map(b => b.getWorldPosition(V())); this.tapa.visible = P.tapa != null; if (P.tapa != null) { const t = J[P.tapa], m = J[P.tapa - 2]; this.tapa.position.copy(t).lerp(m, .35).add(V(0, 0, 3.5)); this.tapa.scale.set(3.4, 6.5, .5); }
    return J;
  }
  verdad(J) { return J.map(p => { const q = p.clone().project(this.cam); return [(q.x + 1) / 2, (1 - q.y) / 2, p.x, p.y, p.z]; }); }
  // varias poses → una foto con desenfoque de movimiento
  foto(Ps) { const g = this.g; Ps.forEach((P, i) => { this.pon(P); this.r.render(this.sc, this.cam); g.globalAlpha = 1 / (i + 1); g.filter = 'none'; g.drawImage(this.r.domElement, 0, 0); }); g.globalAlpha = 1; for (let y = -Math.random() * 200; y < this.H; y += 256) for (let x = -Math.random() * 200; x < this.W; x += 256) g.drawImage(this.grano, x, y); return this.c2; }
}
// ángulo de flexión real de cada articulación, con signo, medido sobre los huesos (igual que lo mide la app)
