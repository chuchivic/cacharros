// Los cuadros: el retrato de la losa, la pared donde se cuelgan y la memoria del navegador donde siguen al volver.
import * as THREE from 'three';
import { W, H } from './pasta-medidas.js'; import { ANCHO, FONDO } from './losa.js'; import { lienzo } from './cosas.js';
export const SITIOS = 6; const LEJOS = -1.45, PASO = 0.74;
const abre = () => new Promise((si, no) => { const p = indexedDB.open('remolino', 1); p.onupgradeneeded = () => p.result.createObjectStore('cuadros', { keyPath: 'id' }); p.onsuccess = () => si(p.result); p.onerror = () => no(p.error); });
const pide = async (modo, f) => { const d = await abre(); try { return await new Promise((si, no) => { const t = d.transaction('cuadros', modo), r = f(t.objectStore('cuadros')); t.oncomplete = () => si(r.result); t.onerror = t.onabort = () => no(t.error); }); } finally { d.close(); } };
export const memoria = { todos: () => pide('readonly', (s) => s.getAll()), guarda: (c) => pide('readwrite', (s) => s.put(c)), quita: (id) => pide('readwrite', (s) => s.delete(id)) };

/** La losa vista desde arriba con la luz de la lámpara. Devuelve la textura al momento y, luego, la imagen para guardarla. */
export function retrato(r, losa, luz) {
  const T = new THREE.WebGLRenderTarget(W, H, { colorSpace: THREE.SRGBColorSpace, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 4, depthBuffer: false });
  const cam = new THREE.OrthographicCamera(-ANCHO / 2, ANCHO / 2, FONDO / 2, -FONDO / 2, 0.1, 3), { uLuz, uCuerpo, uA, uInv } = losa.u, antes = { l: uLuz.value.clone(), c: uCuerpo.value.clone(), w: uA.value.map((a) => a.w), i: uInv.value.clone(), t: r.getRenderTarget(), x: r.xr.enabled };
  losa.cuerpo.updateWorldMatrix(true, true); cam.matrixAutoUpdate = false; cam.matrix.copy(losa.cuerpo.matrixWorld).multiply(new THREE.Matrix4().makeRotationX(-Math.PI / 2).setPosition(0, 1, 0)); cam.updateMatrixWorld(true);
  uLuz.value.copy(luz); uCuerpo.value.identity(); uInv.value.copy(losa.cuerpo.matrixWorld).invert(); for (const a of uA.value) a.w = 0;
  r.xr.enabled = false; r.setRenderTarget(T); r.render(losa.malla, cam); r.setRenderTarget(antes.t); r.xr.enabled = antes.x; uLuz.value.copy(antes.l); uCuerpo.value.copy(antes.c); uInv.value.copy(antes.i); uA.value.forEach((a, i) => { a.w = antes.w[i]; });
  const imagen = async () => { const b = new Uint8Array(W * H * 4); await r.readRenderTargetPixelsAsync(T, 0, 0, W, H, b); const c = Object.assign(document.createElement('canvas'), { width: W, height: H }), x = c.getContext('2d'), I = x.createImageData(W, H); for (let j = 0; j < H; j++) I.data.set(b.subarray((H - 1 - j) * W * 4, (H - j) * W * 4), j * W * 4); for (let i = 3; i < I.data.length; i += 4) I.data[i] = 255; x.putImageData(I, 0, 0); return new Promise((si, no) => c.toBlob((o) => (o ? si(o) : no(new Error('sin imagen'))), 'image/jpeg', 0.92)); };
  return { textura: T.texture, tira: () => T.dispose(), imagen };
}

/** La pared del fondo, con seis sitios. El primero libre enseña un marco vacío, que se enciende cuando la losa se puede colgar. */
export class Pared {
  constructor() {
    const g = this.grupo = new THREE.Group(), yeso = lienzo(1024, 640, (x, w, h) => { const I = x.createImageData(w, h), d = I.data; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const u = i / w * 2 - 1, v = j / h * 2 - 1, l = Math.exp(-(u * u * 1.5 + (v + 0.05) ** 2 * 1.9)), r = (Math.random() - 0.5) * 7 + 3 * Math.sin(i * 0.05 + 3 * Math.sin(j * 0.021)) * Math.sin(j * 0.043), k = (j * w + i) * 4, a = Math.min(1, (1 - Math.abs(u)) * 3.2) * Math.min(1, (1 - Math.abs(v)) * 3.2); d[k] = 34 + 44 * l + r; d[k + 1] = 22 + 32 * l + r; d[k + 2] = 19 + 25 * l + r; d[k + 3] = 255 * a * a * (3 - 2 * a); } x.putImageData(I, 0, 0); });
    const p = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 2.9), new THREE.MeshBasicMaterial({ map: yeso, transparent: true, depthWrite: false })); p.position.set(0, 0.28, LEJOS - 0.02); p.renderOrder = -1; g.add(p);
    const S = new THREE.Shape(), w = ANCHO / 2 + 0.028, h = FONDO / 2 + 0.028, a = ANCHO / 2 - 0.002, b = FONDO / 2 - 0.002; S.moveTo(-w, -h); S.lineTo(w, -h); S.lineTo(w, h); S.lineTo(-w, h); S.lineTo(-w, -h); const q = new THREE.Path(); q.moveTo(-a, -b); q.lineTo(-a, b); q.lineTo(a, b); q.lineTo(a, -b); q.lineTo(-a, -b); S.holes.push(q);
    const marco = new THREE.ExtrudeGeometry(S, { depth: 0.022, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 2 }), madera = new THREE.MeshStandardMaterial({ color: 0x8a5a30, roughness: 0.5, emissive: 0x24140a }), tela = new THREE.PlaneGeometry(ANCHO, FONDO);
    this.L = Array.from({ length: SITIOS }, (_, i) => { const s = new THREE.Group(); s.position.set((i % 3 - 1) * PASO, i < 3 ? 0.46 : -0.1, LEJOS); const m = new THREE.Mesh(marco, madera), c = new THREE.Mesh(tela, new THREE.MeshBasicMaterial({ color: 0xffffff })); c.position.z = 0.008; s.add(m, c); s.visible = false; g.add(s); return { s, c, id: 0, tira: null }; });
    this.L = [1, 0, 2, 4, 3, 5].map((i) => this.L[i]); // se empieza por el centro
    this.hueco = new THREE.Mesh(marco, new THREE.MeshBasicMaterial({ color: 0xffc061, transparent: true, opacity: 0.1, depthWrite: false })); g.add(this.hueco); this.luz = 0.1; this.elige();
  }
  /** El siguiente sitio: uno libre o, si no quedan, el del cuadro más antiguo. */
  elige() { let n = this.L.findIndex((x) => !x.id); if (n < 0) n = this.L.reduce((m, x, i) => (x.id < this.L[m].id ? i : m), 0); this.sigue = n; this.hueco.position.copy(this.L[n].s.position); this.hueco.position.z += this.L[n].id ? 0.012 : 0; this.hueco.scale.setScalar(this.L[n].id ? 1.04 : 1); return n; }
  pon(n, id, textura, tira) { const l = this.L[n]; l.tira?.(); l.id = id; l.tira = tira; l.c.material.map = textura; l.c.material.needsUpdate = true; l.s.visible = true; this.elige(); }
  quita(id) { const l = this.L.find((x) => x.id === id); if (!l) return; l.tira?.(); l.tira = null; l.id = 0; l.c.material.map = null; l.s.visible = false; this.elige(); }
  /** Dónde tiene que acabar la losa para quedar en el sitio n: de pie, con su borde de abajo abajo. */
  sitio(n) { const s = this.L[n].s; s.updateWorldMatrix(true, false); return s.matrixWorld.clone().multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(0, 0, 0.012)); }
  actualiza(dt, alto) { const a = alto ? 0.95 : this.L[this.sigue].id ? 0 : 0.1; this.luz += (a - this.luz) * Math.min(1, dt * 8); this.hueco.material.opacity = this.luz; this.hueco.visible = this.luz > 0.01; }
  /** Cuelga los guardados: en cada sitio, el último que se puso. */
  async carga(todos) { for (const c of todos.sort((a, b) => b.id - a.id)) { const n = this.L[c.sitio]?.id ? this.L.findIndex((x) => !x.id) : c.sitio; if (n < 0 || !this.L[n]) break; const url = URL.createObjectURL(c.imagen); try { const i = new Image(); i.src = url; await i.decode(); if (this.L[n].id) continue; const t = new THREE.Texture(i); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.needsUpdate = true; this.pon(n, c.id, t, () => t.dispose()); } catch { /* una imagen que no se lee no se cuelga */ } finally { URL.revokeObjectURL(url); } } }
}
